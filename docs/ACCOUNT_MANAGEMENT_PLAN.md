# Plan: Account management from the dashboard

**Status:** parked — for later consideration, not yet implemented.
**Branch:** `feat/saas-p5b-embed` (plan only, no code changes).

## Goal
Let a signed-in owner manage identity, credentials, sessions, workspace, and subscription from the app — no support involvement. Read-only-first, destructive actions gated.

## Current state (verified 2026-11-30)
- better-auth **1.7.28**, email+password, `requireEmailVerification`, captcha on sign-up/sign-in only. No account-management options enabled: no `user.changeEmail`, no `user.deleteUser`, no session listing in UI.
- Orgs/chatbots are **hand-rolled** (`organizations`, `organization_members`), not the better-auth organization plugin — so workspace ops stay custom.
- Dashboard is minimal (email display + sign-out + workspace/bot list). Billing portal route already exists (`/api/billing/portal`).

## Scope

**New `/account` page** (linked from dashboard header), four sections:

1. **Profile** — display name (edit inline). Uses built-in `authClient.updateUser({ name })`. Trivial, no verification needed.
2. **Email + password**
   - Change email → enable `user.changeEmail` in auth options; better-auth sends verification to the *new* address and only swaps on click. Show "pending verification" state. Old sessions stay valid (config choice — keep valid, document it).
   - Change password → built-in `changePassword` (requires current password). Add "forgot?" link to existing `/forgot-password` flow.
3. **Sessions** — list active sessions (`authClient.listSessions`) with device/last-active/IP, "revoke" per session + "sign out everywhere" (keep current). Built-in `revokeSession`/`revokeSessions`.
4. **Workspace** — rename organization (custom `PATCH /api/workspace`, owner-only, membership-checked — same pattern as other tenant routes). Show plan + AI-reply usage (reuse `getEntitlement`/`countMonthlyReplies`) with a **"Manage subscription"** button → existing portal route. No plan-change UI here; portal owns that.

**Delete account** — separate danger zone, password + typed confirmation:
- Order: cancel Stripe subscription at period end → delete Vectorize vectors for org → D1 cascade (orgs → chatbots → sources/documents/chunks, conversations/messages, leads, usage) → delete better-auth user (kills sessions).
- Decide: **hard-delete now** (simplest, matches "never share prod data" posture) vs 30-day soft-delete (needs `deleted_at` columns + job). Recommendation: hard-delete; orgs are single-owner today so no orphan-member problem.

## Changes

| Area | Change |
|---|---|
| `lib/auth.ts` | Enable `user.changeEmail`, `user.deleteUser` (with `sendDeleteAccountVerification` via existing Resend sender); keep captcha off these endpoints (session-cookie authed, add per-IP rate limit instead) |
| `lib/auth-client.ts` | Export `updateUser`, `changeEmail`, `changePassword`, `deleteUser`, `listSessions`, `revokeSession(s)` |
| `app/api/workspace/route.ts` (new) | `GET` current org; `PATCH` rename (zod: 2–60 chars, slug untouched) |
| `app/api/account/delete/route.ts` (new) | Password-confirm → Stripe cancel → Vectorize purge → D1 cascade → `deleteUser`. Idempotent per org; audit-log to `logger` |
| `app/(saas)/account/page.tsx` (new) | Server components fetch session+org; client forms per section; reuse shadcn Card/Button/Input/Dialog/Sonner patterns |
| `app/(saas)/dashboard/page.tsx` | Add "Account" link next to sign-out |
| `drizzle/` | No schema change if hard-delete (FK cascades already cover orgs→children; verify `user` FK cascades clear memberships) |

## Security / edge cases
- Sensitive ops (email change, password change, delete) require **fresh auth**: better-auth `requireFreshSession` if available in 1.7.x, otherwise require current-password re-entry (delete already does; add for email change).
- Change-email race: new-address verification token expiry → show "resend" (built-in `sendVerificationEmail` endpoint).
- Last-owner guard: block org abandonment (only member = must delete account, not leave).
- Turnstile: not on authed account routes (cookie + rate limit is the control; keeps CSP/client simple).
- Never leak whether an address is registered (reuse existing ambiguous responses).

## Tests (extend `vitest`, all existing must stay green)
- Unit: rename validation, entitlement/usage numbers on account page loader, delete-order (Stripe-cancel-before-D1) via mocked adapters.
- Tenant isolation: user B cannot rename/delete user A's org (forged org id → 403); session revoke scoped to self.
- E2E (staging, browser): rename → reflected; email change → verify new inbox → login with new email; password change → old password rejected; revoke other session → its calls 401; delete test account → org/chatbot rows gone, subscription `cancel_at_period_end`, vectors unqueryable.

## Rollout
1. Read-only parts first (profile name, sessions list, workspace rename, portal link) → deploy staging → verify.
2. Email/password change → staging E2E with `+staging` inbox.
3. Delete account last (point of no return) → staging E2E on throwaway account → then prod-ready.

**Out of scope**: team invites/roles UI, multiple workspaces per user, org switching, avatar uploads, passkeys/2FA (note as follow-ups; roles column exists for later).
