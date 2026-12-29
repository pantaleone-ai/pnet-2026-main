# snippet-inbox Worker

Email intake for `snippets@pantaleone.net`.

```text
Email Routing → snippet-inbox → validate → GitHub repository_dispatch → snippet PR
```

Bindings/vars in `wrangler.jsonc`:

- `EMAIL` — Cloudflare `send_email` binding for acknowledgements/error replies.
  Reply failures are logged and never block the GitHub dispatch (free-plan
  send restrictions may apply to arbitrary recipients).
- `GITHUB_REPO` — `pantaleone-ai/pnet-2026-main`
- `INBOX_ADDRESS` — `snippets@pantaleone.net`
- `ALLOWED_SENDERS` — comma-separated allowlist

Secret:

```bash
npx wrangler secret put GITHUB_TOKEN --config workers/snippet-inbox/wrangler.jsonc
```

Deploy:

```bash
npx wrangler deploy --config workers/snippet-inbox/wrangler.jsonc
```

Then point the `snippets@pantaleone.net` Email Routing rule at Worker
`pnet-snippet-inbox`. Do not forward that address to Gmail/n8n once the Worker
is live. See `docs/email-routing.md` for the full setup, behavior and rollback.

Local tests:

```bash
npx vitest run workers/snippet-inbox/src/index.test.ts
```
