import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  generateForSource,
  loadContentBySlug,
  loadContentFile,
  type CardSource,
} from "@/lib/social-cards";

function args(name: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === name && process.argv[i + 1]) {
      out.push(process.argv[i + 1]!);
      i += 1;
    }
  }
  return out;
}

function arg(name: string): string | undefined {
  return args(name)[0];
}

function flag(name: string): boolean {
  return process.argv.includes(name);
}

function run(file: string, commandArgs: string[], allowFailure = false): string {
  try {
    return execFileSync(file, commandArgs, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 32 * 1024 * 1024,
    }).trim();
  } catch (error) {
    if (allowFailure) return "";
    const e = error as { stderr?: string; stdout?: string; message?: string };
    throw new Error(
      `${file} ${commandArgs.join(" ")} failed: ${(e.stderr || e.stdout || e.message || "").toString().slice(0, 800)}`,
    );
  }
}

function gh(argsList: string[]): string {
  return run("gh", argsList);
}

function changedContentFiles(fromDeploy: string): string[] {
  const parent = run("git", ["rev-parse", "--verify", `${fromDeploy}^1`], true);
  const base = parent || fromDeploy;
  const output = run("git", [
    "diff",
    "--name-only",
    "--diff-filter=ACMR",
    base,
    fromDeploy,
    "--",
    "features/blog/content",
    "features/ai-snippets/content",
  ]);
  return output
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s.endsWith(".mdx") && existsSync(resolve(process.cwd(), s)));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function waitForDeploy(sha: string): Promise<void> {
  const deadline = Date.now() + 20 * 60 * 1000;
  for (;;) {
    const raw = gh([
      "run",
      "list",
      "--workflow",
      "cf-deploy.yml",
      "--commit",
      sha,
      "--limit",
      "5",
      "--json",
      "databaseId,status,conclusion,headSha",
    ]);
    const runs = JSON.parse(raw) as Array<{
      databaseId: number;
      status: string;
      conclusion: string | null;
      headSha: string;
    }>;
    const mine = runs.find((r) => r.headSha === sha);
    if (mine) {
      if (mine.status === "completed") {
        if (mine.conclusion === "success") return;
        throw new Error(`cf-deploy for ${sha.slice(0, 7)} concluded ${mine.conclusion}`);
      }
    } else {
      // Dispatch is not always visible immediately.
    }
    if (Date.now() > deadline) {
      throw new Error(`timed out waiting for cf-deploy for ${sha.slice(0, 7)}`);
    }
    await sleep(20_000);
  }
}

async function main(): Promise<void> {
  const rootDir = process.cwd();
  const dryRun = flag("--dry-run");
  const fromDeploy = arg("--from-deploy");
  const typeArg = arg("--type");
  const slug = arg("--slug");
  const outputRoot = dryRun ? mkdtempSync(join(tmpdir(), "pnet-social-cards-")) : rootDir;
  let sources: CardSource[] = [];
  if (fromDeploy) {
    const files = changedContentFiles(fromDeploy);
    sources = files.map((file) => loadContentFile(rootDir, file));
  } else if (slug && (typeArg === "blog" || typeArg === "snippet")) {
    sources = [loadContentBySlug(rootDir, typeArg, slug)];
  } else if (slug) {
    throw new Error("--slug requires --type blog|snippet");
  } else {
    console.log(JSON.stringify({ status: "no-content-change", generated: 0 }));
    return;
  }
  if (sources.length === 0) {
    console.log(JSON.stringify({ status: "no-content-change", generated: 0 }));
    return;
  }

  const generated: Array<{ source: string; metadataPath: string; files: string[] }> = [];
  const skipped: Array<{ source: string; reason: string }> = [];
  const now = arg("--now") ?? new Date().toISOString();
  for (const source of sources) {
    if (!source.eligible) {
      skipped.push({
        source: `${source.sourceType}/${source.slug}`,
        reason: source.eligibilityReason,
      });
      continue;
    }
    try {
      const result = await generateForSource({
        rootDir,
        outputRoot,
        source,
        now,
      });
      generated.push({
        source: `${source.sourceType}/${source.slug}`,
        metadataPath: result.metadataPath,
        files: result.filesWritten,
      });
    } catch (error) {
      skipped.push({
        source: `${source.sourceType}/${source.slug}`,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  if (dryRun) {
    rmSync(outputRoot, { recursive: true, force: true });
    console.log(
      JSON.stringify(
        {
          status: "dry-run",
          generated: generated.map((g) => ({
            source: g.source,
            metadataPath: g.metadataPath,
            files: g.files.length,
          })),
          skipped,
        },
        null,
        2,
      ),
    );
    return;
  }

  console.log(JSON.stringify({ generated, skipped }, null, 2));
  if (generated.length === 0) return;

  if (flag("--commit")) {
    run("git", ["config", "user.name", "pantaleone-ai"]);
    run("git", ["config", "user.email", "mdptrading@gmail.com"]);
    const filesToAdd = generated.flatMap((g) => g.files);
    run("git", ["add", ...filesToAdd]);
    const staged = run("git", ["diff", "--cached", "--name-only"], true);
    if (!staged) {
      console.log(JSON.stringify({ status: "nothing-to-commit" }));
      return;
    }
    run("git", [
      "-c",
      "user.name=pantaleone-ai",
      "-c",
      "user.email=mdptrading@gmail.com",
      "commit",
      "-m",
      `chore(social-cards): generate cards for ${generated.map((g) => g.source).join(", ")}`,
    ]);
    run("git", ["fetch", "origin", "main"]);
    run("git", ["rebase", "origin/main"]);
    try {
      run("git", ["push", "origin", "HEAD:main"]);
    } catch (pushError) {
      const token = process.env.PROJECTS_TOKEN;
      if (!token) throw pushError;
      const remote = run("git", ["remote", "get-url", "origin"]);
      const authed = remote.replace(
        /^https:\/\//,
        `https://x-access-token:${token}@`,
      );
      run("git", ["push", authed, "HEAD:main"]);
    }
  }
  if (flag("--wait-deploy")) {
    const sha = run("git", ["rev-parse", "HEAD"]);
    gh(["workflow", "run", "cf-deploy.yml", "--ref", "main", "-f", "promote=true"]);
    await waitForDeploy(sha);
  }
  if (flag("--enqueue")) {
    const metadataArgs = generated.flatMap((g) => ["--metadata", g.metadataPath]);
    const output = execFileSync(
      "npx",
      ["tsx", "scripts/social-cards/enqueue.ts", ...metadataArgs],
      { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
    );
    console.log(output);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
