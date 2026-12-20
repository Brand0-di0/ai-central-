# AI Central — Pre-AIC Beta Readiness Report

**Snapshot:** 2026-12-20  
**Scope:** Complete and verify the platform foundation up to the point immediately before AIC's actual intelligence/persona implementation. AIC's autonomous orchestration, personality, companion/avatar behavior, and specialist-agent runtime are deliberately out of scope for this stage.

## Executive result

**The closed-beta web app is deployed, and its core backend foundation is substantially present. It is not yet ready to be described as a fully verified, multi-user beta.** The latest frontend checks and GitHub Pages deployment both succeeded for commit `37b91546da5c79e5c8b59a21eb465801811fcedc`.

Do not start AIC implementation until the founder setup and security blockers below are reviewed and the real multi-account flows have been tested.

## Verified deployment

- GitHub default branch: `main`.
- GitHub Pages app: https://brand0-di0.github.io/ai-central-/
- Latest AIC frontend workflow: success.
- Latest Pages build/deployment workflow: success.
- Supabase project: `AI Central`, status `ACTIVE_HEALTHY`, region `eu-west-1`.
- Supabase migration history: 27 migrations present.
- Active Edge Functions: `ai-gateway`, `ai-chat`, `beta-admin`, and `system-guardian`.
- The hourly Guardian cron job is active at `0 * * * *`.
- Private Storage buckets `aic-avatars` and `aic-dm-files` exist.
- The deployed database contains beta access/entitlement, profile, post, feedback, project, friendship, direct-message, server/channel, AI conversation, provider-connection, and Guardian tables.
- The deployed AI gateway contains adapters for OpenAI, Anthropic, Gemini, and OpenRouter, supports user-managed provider keys stored through Vault, and enforces a server-side rolling-hour usage reservation. This confirms deployed code, not a successful live provider request.

## Current beta capabilities present in the code/database

- Supabase email/password authentication and beta access gate.
- Profile editing and visibility controls.
- Community feed and private beta feedback.
- Project listings (not checkout or payments).
- Friend requests and private direct messages.
- Community servers, memberships, channels, and server chat.
- Private profile-image and direct-message attachment storage.
- Multi-provider AI workspace and persistent per-user AI chat history.
- Owner-only beta administration and temporary Pro entitlement records.
- Read-only System Guardian health scans and review proposals.
- Mobile-first appearance preferences and themes.

These are implementation/deployment findings. They are not a substitute for authenticated end-to-end testing of every user flow.

## Blocking items before inviting a wider beta cohort

### 1. Founder identity is not initialized

Live database checks found:
- One Auth user account.
- One currently active beta-access grant.
- Zero rows in `public.aic_owner_identity`.
- The latest Guardian scan reports that `AIC_OWNER_USER_ID` is missing or invalid.

Until the correct founder Auth UUID is configured as the server-side Supabase Edge Function secret `AIC_OWNER_USER_ID`, the owner-only beta administration and Guardian report controls cannot be considered fully initialized. Do not send passwords, service-role keys, or provider keys in chat or commit them to Git.

### 2. Critical Supabase security-advisor finding

Supabase's security advisor marks `private.profile_name_change_events` as **critical: RLS disabled**. The advisor's suggested statement is:

```sql
ALTER TABLE "private"."profile_name_change_events" ENABLE ROW LEVEL SECURITY;
```

**This statement has not been run.** Enabling RLS without policies blocks direct access to the table. Review its actual access paths and choose the intended policies before applying the change; do not blindly add broad client policies. This report records the finding rather than changing production security behavior automatically.

### 3. Additional Supabase advisor findings

- Warning: leaked-password protection is disabled in Supabase Auth.
- Warning: `pg_net` is installed in the `public` schema.
- Informational: nine RLS-enabled tables have no client policies. Several appear intentionally restricted to service-role/Edge Function access; verify each intended access path and keep them private.
- The two application Storage buckets checked are private.

### 4. Real multi-user testing is still missing

The project currently has only one Auth user, so the following have not been verified with two independent accounts:
- Friend request lifecycle and private DM access boundaries.
- DM attachment upload/download authorization.
- Server membership, channel messaging, and realtime delivery.
- Beta access grant/revoke behavior for an ordinary invited tester.
- Profile visibility and private-viewer behavior across different accounts.

No testers have been invited through the verified live account data, and no feedback or AI chat records currently exist.

### 5. Provider live test is still required

The multi-provider gateway is deployed, but this inspection did not reveal provider secrets (secrets are intentionally not readable here) and no AI conversation records exist. Before calling AI Workspace operational, test a real request with an authorized provider credential and verify that:
- The selected provider/model is accurately identified.
- No credential reaches browser storage or GitHub.
- Usage reservation and rate limits work.
- Provider failures and unavailable credentials are shown honestly.

Consumer subscriptions must not be represented as API access unless the provider officially supports that exact flow. Follow provider account eligibility and guardian-consent requirements.

## Known incomplete or intentionally disabled areas

- AIC's actual personality, orchestration/agent runtime, persistent companion behavior, and self-directed tool use: **not started in this stage**.
- AIC mascot/character visual design and its movable companion interaction: design decisions still pending.
- Per-task context consent and a complete scoped/revocable permission ledger.
- Automated owner notifications and automated repair execution. Guardian is read-only; proposal review does not apply production changes.
- Attachments in public posts and server chat.
- Online presence and typing indicators.
- Full Design Studio and data import/export.
- Marketplace checkout, refunds, seller payouts, and real-money transactions.
- Complete premium feature enforcement beyond the current temporary entitlement records.

## Stop point

The requested stop point is immediately before AIC implementation. Do not begin the AIC brain, personality, agent network, avatar runtime, or autonomous capabilities until the founder and product-design review is complete.

The beta foundation is deployed; the outstanding tasks are security review, founder configuration, provider verification, and multi-account end-to-end testing. A successful GitHub build alone does not clear these blockers.
