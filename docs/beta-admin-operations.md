# AIC Closed-Beta Admin Operations

**Live status (2026-12-30):** `beta-admin` v7 is deployed and uses the locked canonical owner row in `public.aic_owner_identity`. The owner identity is not currently initialized: `private.aic_founder_setup` remains `awaiting_verified_owner`. The owner panel and owner-only operations therefore remain blocked until the intended founder account is confirmed and the secure one-time bootstrap is completed.

**Important correction:** older versions of this document referred to an `AIC_OWNER_USER_ID` Edge Function secret. That is obsolete. Do **not** create or set that secret, and do not edit `public.aic_owner_identity` manually. Current owner verification reads the locked canonical database identity; client fields, profile names and mutable metadata do not grant ownership.

## What is deployed

The `beta-admin` Edge Function accepts authenticated owner actions after validating the JWT and comparing the signed-in user ID with the canonical owner identity. When correctly initialized, the owner-only panel supports:

- Tester beta access grants (1–90 days) and revocations.
- Temporary Pro trials and Plus gift entitlement records.
- Plan catalogue management while sales remain forcibly disabled.
- Private-profile viewer allowlist management.
- Beta feedback review.
- Server-side owner checks independent of the UI.

The edge function fails closed while the canonical owner identity is absent. An Auth account existing or having signed in is not by itself evidence that it is the intended founder.

## Single-owner authority and security boundary

- There is one application root owner. The owner ID is stored in the locked `public.aic_owner_identity` row and can be read only by privileged server-side code.
- The founder setup record is in the private `private.aic_founder_setup` table. It currently reports `awaiting_verified_owner`.
- No browser form, profile name, email display label, localStorage value, or client-selected account role may grant owner privileges.
- Do not make any AI agent, automation, bot or ordinary tester a root owner.
- Guardian is report-only: a proposal review is not a production repair. Scheduled AIC automations generate private reports only and do not execute external actions.
- Never expose service-role keys, provider secrets, auth tokens or the founder's account credentials to the frontend, an AI model, a repository, or chat.

## Current live Edge Functions

- `beta-admin` v7 — owner-only beta administration.
- `system-guardian` v18 — scheduled/manual health scans, report list, owner alerts and read-state actions; owner interface requires founder bootstrap.
- `aic-core` v4 — per-user memory, task planning/status, automation blueprints/runs, approvals/audit and server bot blueprints.
- `ai-gateway` v7 and `ai-chat` v6 — provider model catalogue, user-managed secret storage, single/parallel model calls and persistent chat support.

## Founder bootstrap — required before admin use

1. Confirm which existing Auth account is intended to own AI-Central. The live project has one email-confirmed Auth user that previously signed in, but the application must not assume this account belongs to the intended founder.
2. Complete the reviewed one-time secure bootstrap for that confirmed account.
3. Verify that `public.aic_owner_identity` contains exactly one locked owner row and that `private.aic_founder_setup` records its completion.
4. Verify that `beta-admin` `check_owner` and the owner-only UI work for that account.
5. Use an independent non-owner account to confirm that owner actions return forbidden.
6. Never send passwords, email confirmation codes, session tokens, service-role keys, or provider API keys in chat.

The live project currently has 1 Auth user, 0 profile rows, 0 beta-access rows and 0 owner-identity rows. Do not bind that account without explicit confirmation and the reviewed secure setup path.

## Supported owner actions

The deployed function validates each action server-side. Current action families include:

- `check_owner`, `list_feedback`, `list_private_viewers`, `add_private_viewer`, `remove_private_viewer`.
- `list_plans`, `update_plan_config` (sales remain disabled).
- `grant_access`, `revoke_access`, `grant_pro`, `revoke_pro`, `grant_plus_gift`, `revoke_plus_gift`.

The function does not create Auth users, send email invitations, enable checkout, charge payments, or give the AI system unrestricted production authority.

## Beta and privacy rules

- Beta access is separate from Pro/Plus entitlements. A user can have an Auth account but no beta access.
- Tester access must be granted/revoked through the verified owner UI once bootstrap is complete.
- Private-profile visibility and allowlist controls are checked server-side.
- Username changes are limited to once per rolling 7 days; display-name changes are limited to twice per rolling 3 days. PostgreSQL constraints/triggers enforce the limits.
- A beta grant does not imply access to someone else's private profile, DMs, files, provider credentials, or project data.

## Runtime verification still required

- Founder sign-in, profile creation, beta access and owner panel.
- Non-owner denial for every owner-only operation.
- Grant/revoke behavior with a second test account.
- Cross-account DM, server-channel, attachment and private-profile isolation.
- One actual provider response using an eligible credential.
- Review of remaining Supabase Auth leaked-password-protection warning.

No database passwords, service-role keys, provider keys, session tokens or recovery codes belong in this document.