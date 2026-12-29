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
publishes directly: n8n forwards the email to GitHub, a GitHub Action validates
it and opens a PR, and merging the PR publishes the snippet and triggers the
normal social-card workflow.

### One-time setup

1. Email Routing: add an explicit rule for `snippets@pantaleone.net` forwarding
   to `mattpantaleone@gmail.com` (keep the existing catch-all unchanged).
2. Gmail: Gmail forwarding already preserves the original `To:` domain.
   The Gmail trigger uses the search query `to:snippets@pantaleone.net`, so
   no Gmail label or filter is required. Confirm the Gmail OAuth2 credential in
   n8n is connected and authorized; if it is expired, reconnect it in n8n.
3. n8n: import `workflows/n8n-snippet-email.json`. Select the Gmail OAuth2
   credential on the trigger and a GitHub OAuth2 credential on the HTTP Request
   node (Predefined Credential Type → GitHub OAuth2; the token needs repository
   access for `pantaleone-ai/pnet-2026-main`). Activate the workflow. Alternatively
   the HTTP node can use a Header Auth credential with
   `Authorization: Bearer <GitHub PAT>` if a GitHub OAuth credential is not
   available.
4. GitHub: confirm Actions variable `SNIPPET_EMAIL_ALLOWED_SENDERS` (comma
   separated) or rely on the defaults: `matt@pantaleone.net`,
   `mattpantaleone@gmail.com`. Add Actions secret `RESEND_API_KEY` if reply
   emails should be sent (optional; the PR still opens without it).
5. `PROJECTS_TOKEN` is preferred for opening the PR when available so the
   normal `pull_request` checks and preview deployment trigger; the default
   `GITHUB_TOKEN` remains a fallback.
6. Send a test email from an allowlisted address with a short description, a
   `##` heading, and one fenced code block. Confirm exactly one
   `snippet-email/*` branch/PR is created.

### n8n payload

The workflow's Set node emits:

```json
{
  "from": "sender@example.com",
  "to": "snippets@pantaleone.net",
  "subject": "Snippet title",
  "text": "plain body",
  "html": "optional html body",
  "messageId": "gmail message id",
  "threadId": "gmail thread id",
  "date": "email date"
}
```

The HTTP Request node calls GitHub `POST /repos/pantaleone-ai/pnet-2026-main/dispatches`
with `event_type: "snippet-email"` and that payload.

### GitHub Action

`.github/workflows/snippet-email.yml` triggers on `repository_dispatch:
[snippet-email]`. It runs `scripts/snippet-email/process.ts`, which:

- enforces the allowlist, recipient, reply/auto-mail guards, size limit and
  duplicate branch guard;
- parses plain text or HTML-only mail with the shared parser in
  `lib/snippet-email/`;
- derives frontmatter and slug, rejects collisions/topics/related errors;
- writes `features/ai-snippets/content/<slug>.mdx` on
  `snippet-email/<hash>-<slug>`;
- runs `python3 scripts/editorial-audit.py --strict`;
- commits, pushes, and opens a PR labeled `source:inbound-email`; it does not
  merge;
- replies through Resend from `snippets@pantaleone.net` when configured.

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

- Disable or delete the n8n workflow and remove the Gmail filter.
- Remove the explicit `snippets@pantaleone.net` Email Routing rule.
- Disable `.github/workflows/snippet-email.yml` in Actions if needed.
- The catch-all and all existing human mail routing remain unchanged.

## Rollback (per domain, instant)

`wrangler email routing rules update <domain> catch-all --action-type drop
--zone-id <zone-id>` then optionally
`wrangler email routing disable <domain>`. Destinations, MX, and prio-0
rules are untouched by a drop flip.
