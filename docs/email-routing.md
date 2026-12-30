# Email Routing — catch-all map, Gmail labels, inbound triage pilot

All 9 zones: Email Routing **enabled**, catch-all → **forward to
`mattpantaleone@gmail.com`**, apex MX → `route*.mx.cloudflare.net`.
Applied 2026-10-14 via `wrangler email routing` (see git history).
Second destination `davidpantaleone@gmail.com` created 2026-10-20
(**pending verification** — do NOT add to any rule until `verified` is set;
an unverified destination stalls the rule). After David clicks the
verification link, extend the mixphd catch-all (or explicit rules) to
`["mattpantaleone@gmail.com", "davidpantaleone@gmail.com"]`.
(A misspelled `david.pantaleone@gmail.com` entry was created and deleted
2026-10-20; never referenced by any rule.)
Custom prio-0 rules (`matt@aicapturelab.com`, `aiceo@aiceo.io`,
`matt@synthetic.pics`) take precedence over their catch-alls and were left intact.
`send.proswing.net` (SES) untouched.

## Delivery evidence (2026-10-20)

Resend probe `probe@pantaleone.net → probe-<ts>@mixphd.com`
(Resend id `01a15a52-527a-7297-8a77-951b173273a2`) accepted for delivery
through the catch-all. Confirm receipt in the Gmail inbox (unique subject
`mixphd catch-all probe <ts>`). Earlier missing test mails were almost
certainly same-account sends (Gmail swallowing mail forwarded back into
the sending mailbox) — always retest from a different sender.

## Per-domain Gmail labels (manual, 5 min, one-time)

Forwarding preserves the original `To:` domain, so filter on it.
Gmail → Settings → Filters → Create filter → **To:** `*@<domain>` →
Create → Apply label `<Label>`, Never send to spam.

| To domain | Label |
|---|---|
| `*@aicapturelab.com` | `AICaptureLab` |
| `*@aiceo.io` | `AICEO` |
| `*@mixphd.com` | `MixPHD` |
| `*@pantaleone.net` | `Pantaleone` |
| `*@print3dmodels.com` | `Print3DModels` |
| `*@profitsignals.xyz` | `ProfitSignals` |
| `*@proswing.net` | `ProSwing` |
| `*@rapigent.com` | `Rapigent` |
| `*@synthetic.pics` | `SyntheticPics` |

## Inbound → GitHub pilot (MixPHD, n8n)

- Routing: `support@mixphd.com` explicit forward rule
  (`support triage pilot`, prio 0) → Gmail. Catch-all stays human-only.
- Workflow file: `workflows/n8n-mixphd-inbound-triage.json` — import into
  n8n (`Workflows → Import from file`), connect Gmail OAuth2 + GitHub
  credentials, activate. Default mode is **dry-run OFF but gated**: issues are
  created `status:queued` + `source:inbound-email` + `site:mixphd` + `P2`
  and assigned for human review — no auto-execution. Close the loop by
  resolving the issue in the repo queue (`pick-next` / orchestrators pick
  it up like any other queued issue).
- Verify: send test mail to `support@mixphd.com` → exactly one issue with a
  `Message-ID` dedupe key; send spam sample → no issue; resend same mail →
  still one issue.
- Rollback: disable the n8n workflow; delete the `support@` rule
  (catch-all keeps delivering to Gmail regardless).

## Snippet email intake (`snippets@pantaleone.net`)

This is the low-friction path for adding AI Snippets by email. It never
publishes directly: Cloudflare Email Routing sends the message to the
`snippet-inbox` Worker, which validates it and dispatches a GitHub event; a
GitHub Action creates the PR, and merging the PR publishes the snippet and
triggers the normal social-card workflow.

### One-time setup

1. Deploy the Worker from `workers/snippet-inbox`:

   ```bash
   npx wrangler deploy --config workers/snippet-inbox/wrangler.jsonc
   npx wrangler secret put GITHUB_TOKEN --config workers/snippet-inbox/wrangler.jsonc
   ```

   `GITHUB_TOKEN` is a GitHub PAT with contents write access to
   `pantaleone-ai/pnet-2026-main` so the Worker can call repository dispatch.
   Bindings/vars are in `workers/snippet-inbox/wrangler.jsonc`: `EMAIL`
   send-email binding, `GITHUB_REPO`, `INBOX_ADDRESS`, `ALLOWED_SENDERS`.

2. Email Routing: point `snippets@pantaleone.net` at the Worker
   (`pnet-snippet-inbox`) instead of forwarding to Gmail. Keep the existing
   catch-all unchanged.

   ```bash
   npx wrangler email routing rules update pantaleone.net <rule-id> \
     --action-type worker --action-value pnet-snippet-inbox
   ```

3. GitHub: confirm Actions variable `SNIPPET_EMAIL_ALLOWED_SENDERS` (comma
   separated) or rely on the defaults: `matt@pantaleone.net`,
   `mattpantaleone@gmail.com`. Optional: add `RESEND_API_KEY` for GitHub Action
   replies, or rely on the Worker’s `EMAIL` binding for acknowledgements.
4. `PROJECTS_TOKEN` should be present: it is preferred for opening the PR
   (and triggers the PR checks) and used by the auto-merge workflow so the
   merge push triggers production deployment and the post-deploy card flow.
   The default `GITHUB_TOKEN` remains a fallback.
5. Send a test email from an allowlisted address with a `##` heading and one
   fenced code block. A leading description paragraph is optional. Confirm
   exactly one `snippet-email/*` branch/PR is created.

The n8n/Gmail path is retired for snippets. Do not reactivate
`Pantaleone snippet email` in n8n.

### Worker flow

`workers/snippet-inbox/src/index.ts`:

- receives the raw MIME message from Email Routing;
- parses it with `postal-mime`;
- validates it with the shared parser in `lib/snippet-email/` (allowlist,
  recipient, reply/auto-mail guards, size limit, heading/code/topics/language,
  unsafe MDX);
- on validation failure, replies with the specific error and stores nothing;
- on success, dispatches `snippet-email` to GitHub with the normalized payload
  and a `User-Agent` header (required by GitHub’s REST API);
- if `repository_dispatch` fails, falls back to dispatching the same
  `.github/workflows/snippet-email.yml` via `workflow_dispatch`;
- replies with an acknowledgement. Reply delivery is best-effort: on the
  Workers Free plan the `send_email` binding may only reach verified
  destination addresses, so reply failures are logged and never block the
  GitHub dispatch.

The Worker does not hold a queue or retry store. Duplicate messages are
deduplicated by the deterministic `snippet-email/<hash>-<slug>` branch in the
GitHub Action. If both GitHub dispatch paths fail, the Worker replies with a
temporary failure and asks the sender to resend.

### GitHub Action

`.github/workflows/snippet-email.yml` triggers on `repository_dispatch:
[snippet-email]` (or the Worker’s `workflow_dispatch` fallback). It runs
`scripts/snippet-email/process.ts`, which:

- enforces the allowlist, recipient, auto-submitted/reply guards, size limit
  and duplicate branch guard;
- parses plain text or HTML-only mail with the shared parser in
  `lib/snippet-email/`;
- derives frontmatter and slug, rejects collisions/topics/related errors;
- writes `features/ai-snippets/content/<slug>.mdx` on
  `snippet-email/<hash>-<slug>`;
- runs `python3 scripts/editorial-audit.py --strict`;
- commits, pushes, and opens a PR labeled `source:inbound-email` and
  `snippet-email`;
- replies through Resend from `snippets@pantaleone.net` when configured.

### Automatic merge

`.github/workflows/snippet-email-automerge.yml` runs after `quality-gate` and
`cf-deploy` complete. It merges a PR only when:

- it is an open, non-draft PR on a `snippet-email/*` branch from this repo;
- it carries the `snippet-email` label and still points at the checked commit;
- `quality-gate/verify` and `cf-deploy/deploy` both passed, with no other
  failing or pending check.

It merges with `--match-head-commit`, deletes the branch, and the resulting
production deploy triggers the normal post-deploy social-card workflow. A
failed check blocks auto-merge; a person can still fix or merge manually.

Local dry-run:

````bash
cat > /tmp/snippet-email.json <<'JSON'
{
  "from": "matt@pantaleone.net",
  "to": "snippets@pantaleone.net",
  "subject": "Test snippet",
  "text": "Description.\n\n## A heading\n\n```ts\nconst x = 1;\n```",
  "messageId": "<test@local>"
}
JSON
npm run snippets:email -- --payload-file /tmp/snippet-email.json --dry-run
````

### Rollback

- Point `snippets@pantaleone.net` Email Routing back to Gmail/forwarding or
  remove the explicit rule.
- Redeploy or delete Worker `pnet-snippet-inbox` with
  `npx wrangler delete --config workers/snippet-inbox/wrangler.jsonc`.
- Disable `.github/workflows/snippet-email.yml` in Actions if needed.
- The catch-all and all existing human mail routing remain unchanged.

## Rollback (per domain, instant)

`wrangler email routing rules update <domain> catch-all --action-type drop
--zone-id <zone-id>` then optionally
`wrangler email routing disable <domain>`. Destinations, MX, and prio-0
rules are untouched by a drop flip.
