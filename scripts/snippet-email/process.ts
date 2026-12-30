import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  DEFAULT_ALLOWED_SENDERS,
  SNIPPET_EMAIL_ADDRESS,
  extractEmailAddress,
  parseSnippetEmail,
  type SnippetDraft,
  type SnippetEmailPayload,
} from "@/lib/snippet-email";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  if (i === -1) return undefined;
  const value = process.argv[i + 1];
  return value && !value.startsWith("--") ? value : undefined;
}

function flag(name: string): boolean {
  return process.argv.includes(name);
}

function run(
  file: string,
  args: string[],
  opts: { allowFailure?: boolean; env?: NodeJS.ProcessEnv } = {},
): { ok: boolean; stdout: string; stderr: string; error?: string } {
  try {
    const stdout = execFileSync(file, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 32 * 1024 * 1024,
      env: opts.env ?? process.env,
    });
    return { ok: true, stdout: stdout.trim(), stderr: "" };
  } catch (error) {
    const e = error as { stdout?: string | Buffer; stderr?: string | Buffer; message?: string };
    const result = {
      ok: false,
      stdout: String(e.stdout ?? "").trim(),
      stderr: String(e.stderr ?? "").trim(),
      error: e.message,
    };
    if (opts.allowFailure) return result;
    throw new Error(`${file} ${args.join(" ")} failed: ${(result.stderr || result.stdout || result.error || "").slice(0, 1200)}`);
  }
}

function parsePayload(): SnippetEmailPayload {
  const file = arg("--payload-file");
  const envName = arg("--payload-env") ?? "SNIPPET_EMAIL_PAYLOAD";
  const raw = file ? readFileSync(resolve(file), "utf8") : process.env[envName] ?? "";
  if (raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as Partial<SnippetEmailPayload> | null;
      if (parsed && typeof parsed.from === "string" && parsed.from.trim()) {
        return parsed as SnippetEmailPayload;
      }
    } catch {
      if (file) throw new Error("Snippet email payload file is not valid JSON");
    }
  }
  const inputsRaw = process.env.SNIPPET_EMAIL_INPUTS?.trim();
  if (inputsRaw) {
    const inputs = JSON.parse(inputsRaw) as Record<string, string | undefined>;
    if (inputs.from) {
      return {
        from: inputs.from,
        to: inputs.to ?? "",
        subject: inputs.subject ?? "",
        text: inputs.text ?? "",
        html: inputs.html ?? "",
        messageId: inputs.messageId ?? inputs.message_id ?? "",
        date: inputs.date ?? "",
      };
    }
  }
  throw new Error("No snippet email payload found");
}

function existingSnippetSlugs(root: string): string[] {
  const dir = join(root, "features/ai-snippets/content");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => file.replace(/\.mdx$/, ""));
}

function allowedSenders(): string[] {
  const raw = process.env.SNIPPET_EMAIL_ALLOWED_SENDERS?.trim();
  if (!raw) return [...DEFAULT_ALLOWED_SENDERS];
  return raw.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
}

async function sendReply(
  to: string,
  subject: string,
  text: string,
  dryRun: boolean,
): Promise<void> {
  if (dryRun || flag("--no-reply")) {
    console.log("reply skipped (dry-run or --no-reply)");
    return;
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log("reply skipped (RESEND_API_KEY not configured)");
    return;
  }
  const from = process.env.SNIPPET_EMAIL_FROM ?? "Snippets <snippets@pantaleone.net>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      console.error(
        `snippet-email reply failed (${res.status}): ${(await res.text()).slice(0, 300)}`,
      );
    } else {
      console.log(`reply sent to ${to}`);
    }
  } catch (err) {
    console.error(
      `snippet-email reply failed: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

function validationFailureOutput(): { ok: boolean; output: string } {
  const result = run("python3", ["scripts/editorial-audit.py", "--strict"], {
    allowFailure: true,
  });
  const output = `${result.stdout}\n${result.stderr}`.trim();
  return { ok: result.ok, output: output.slice(-1200) };
}

function pushBranch(branch: string): void {
  const direct = run("git", ["push", "-u", "origin", branch], { allowFailure: true });
  if (direct.ok) return;
  const token = process.env.PROJECTS_TOKEN;
  if (!token) {
    throw new Error(`git push failed: ${direct.stderr.slice(0, 400)}`);
  }
  const remote = run("git", ["remote", "get-url", "origin"]).stdout;
  const authed = remote.replace(/^https:\/\//, `https://x-access-token:${token}@`);
  const retry = run("git", ["push", authed, `${branch}:${branch}`], { allowFailure: true });
  if (!retry.ok) {
    throw new Error(`git push fallback failed: ${retry.stderr.slice(0, 400)}`);
  }
}

function createPullRequest(opts: {
  branch: string;
  title: string;
  bodyFile: string;
}): string {
  const args = [
    "pr",
    "create",
    "--base",
    "main",
    "--head",
    opts.branch,
    "--title",
    opts.title,
    "--body-file",
    opts.bodyFile,
    "--label",
    "source:inbound-email",
    "--label",
    "snippet-email",
  ];
  const pat = process.env.PROJECTS_TOKEN;
  if (pat) {
    const preferred = run("gh", args, {
      allowFailure: true,
      env: { ...process.env, GH_TOKEN: pat, GITHUB_TOKEN: pat },
    });
    if (preferred.ok) return preferred.stdout;
  }
  const first = run("gh", args, { allowFailure: true });
  if (first.ok) return first.stdout;
  throw new Error(`gh pr create failed: ${first.stderr.slice(0, 500)}`);
}

function buildPrBody(opts: {
  payload: SnippetEmailPayload;
  sender: string;
  draft: SnippetDraft;
  validation: string;
}): string {
  const { draft, payload, sender, validation } = opts;
  return [
    `## Summary`,
    ``,
    `Adds an AI Snippet submitted by email.`,
    ``,
    `- Title: ${draft.title}`,
    `- Slug: \`${draft.slug}\``,
    `- Language: \`${draft.language}\``,
    `- Topics: ${draft.topics.map((t) => `\`${t}\``).join(", ")}`,
    `- Description: ${draft.description}`,
    ...(draft.related.length
      ? [`- Related snippets: ${draft.related.map((s) => `\`${s}\``).join(", ")}`]
      : []),
    ``,
    `## Source`,
    ``,
    `- Submitted via: \`${SNIPPET_EMAIL_ADDRESS}\``,
    `- Sender: \`${sender}\``,
    `- Email subject: ${payload.subject}`,
    `- Gmail message ID: \`${draft.messageId}\` (hash \`${draft.messageIdHash}\`)`,
    `- Email date: \`${payload.date ?? "unknown"}\``,
    `- Branch: \`${draft.branchName}\``,
    ``,
    `## Validation`,
    ``,
    `- Parser: exact source preservation, title/H2/fence checks, topic and related-slug validation.`,
    `- \`python3 scripts/editorial-audit.py --strict\` passed.`,
    `- PR quality-gate and preview deploy/build checks must pass.`,
    `- After both checks pass, the \`snippet-email-automerge\` workflow merges this PR automatically.`,
    `${validation ? `\n<details><summary>Editorial output</summary>\n\n\`\`\`text\n${validation}\n\`\`\`\n</details>` : ""}`,
    ``,
    `## Review`,
    ``,
    `This PR was generated from an inbound email and is eligible for automatic merge after all required checks pass. Merging publishes the snippet and queues the normal social-card workflow.`,
  ].join("\n");
}

async function main(): Promise<void> {
  const root = resolve(arg("--root") ?? process.cwd());
  const dryRun = flag("--dry-run");
  const payload = parsePayload();
  const sender = extractEmailAddress(payload.from ?? "");
  const existingSlugs = existingSnippetSlugs(root);
  const result = parseSnippetEmail(payload, {
    allowedSenders: allowedSenders(),
    now: new Date().toISOString(),
    existingSlugs,
  });

  if (!result.ok) {
    console.error(JSON.stringify({ status: "rejected", code: result.code, message: result.message }));
    if (result.reply && sender) {
      await sendReply(
        sender,
        "Snippet email needs changes",
        `${result.message}\n\nSend a new email to snippets@pantaleone.net when corrected. Include the snippet title as the subject and a fenced code block in the body.`,
        dryRun,
      );
    }
    return;
  }

  const { draft } = result;
  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          status: "dry_run",
          slug: draft.slug,
          title: draft.title,
          language: draft.language,
          topics: draft.topics,
          related: draft.related,
          branchName: draft.branchName,
          markdown: draft.markdown,
        },
        null,
        2,
      ),
    );
    return;
  }

  const remoteBranch = run(
    "git",
    ["ls-remote", "--heads", "origin", `refs/heads/${draft.branchName}`],
    { allowFailure: true },
  );
  if (remoteBranch.ok && remoteBranch.stdout) {
    console.log(JSON.stringify({ status: "duplicate_message", branch: draft.branchName }));
    return;
  }

  const relativePath = `features/ai-snippets/content/${draft.slug}.mdx`;
  const filePath = join(root, relativePath);
  if (existsSync(filePath)) {
    const message = `Snippet "${draft.slug}" already exists on this branch. Use a different subject or update the existing snippet in a PR.`;
    console.error(JSON.stringify({ status: "rejected", code: "slug_collision", message }));
    await sendReply(sender, "Snippet email needs changes", message, false);
    return;
  }

  writeFileSync(filePath, draft.markdown);
  const validation = validationFailureOutput();
  if (!validation.ok) {
    rmSync(filePath, { force: true });
    const message = `The generated snippet did not pass editorial validation.\n\n${validation.output}`;
    console.error(JSON.stringify({ status: "rejected", code: "validation_failed", message }));
    await sendReply(sender, "Snippet email needs changes", message, false);
    return;
  }

  const tempDir = mkdtempSync(join(tmpdir(), "snippet-email-"));
  const prBodyPath = join(tempDir, "pr-body.md");
  try {
    run("git", ["config", "user.name", "pantaleone-ai"]);
    run("git", ["config", "user.email", "mdptrading@gmail.com"]);
    run("git", ["checkout", "-b", draft.branchName]);
    run("git", ["add", relativePath]);
    run("git", [
      "commit",
      "-m",
      `feat(snippets): add ${draft.slug} from email`,
    ]);
    pushBranch(draft.branchName);

    writeFileSync(
      prBodyPath,
      buildPrBody({ payload, sender, draft, validation: validation.output }),
    );
    const prUrl = createPullRequest({
      branch: draft.branchName,
      title: `feat(snippets): add ${draft.title} from email`,
      bodyFile: prBodyPath,
    });
    console.log(
      JSON.stringify({
        status: "pr_opened",
        slug: draft.slug,
        branch: draft.branchName,
        pr: prUrl,
      }),
    );
    await sendReply(
      sender,
      `Snippet PR opened: ${draft.title}`,
      [
        `Your snippet email was accepted.`,
        ``,
        `PR: ${prUrl}`,
        `Required checks: quality-gate verify and cf-deploy preview.`,
        ``,
        `The PR will auto-merge after both checks pass, then publish the snippet and trigger the social-card workflow.`,
      ].join("\n"),
      false,
    );
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
