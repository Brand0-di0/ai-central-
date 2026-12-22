# AI Central — Pre-AIC Beta Readiness Report

> **Current verified snapshot — 2026-12-23 (supersedes older dated notes below)**
> - GitHub `main` contains the current Guardian v14, RLS monitoring, stale-proposal resolution, database-type, UI, and regression-test changes. The latest frontend CI run is successful; the latest Pages deployment is still being checked.
> - Supabase Edge Functions are active: `ai-gateway` v3, `ai-chat` v6, `beta-admin` v5, `system-guardian` v14.
> - The latest live Guardian scan completed successfully: 26 tables checked, RLS verified on all 26, zero findings, zero criticals, zero warnings. It resolved 68 stale proposals; no production repair was applied.
> - The database now enforces paired post-media metadata and has the missing social indexes. Guardian's RLS inspection RPC is executable only by `service_role`.
> - Supabase's current security scan reports no critical findings. Two warnings remain: Auth leaked-password protection is disabled, and `pg_net` is in `public`. `pg_net` is non-relocatable and is used by the hourly Guardian job; do not move it blindly.
> - There is one Auth account and zero saved user-provider connections. Vault currently contains only the Guardian cron secret. A real provider generation request and two-account tests therefore remain unverified.
> - The owner identity row is configured. The founder must still sign in to verify the owner-only UI; leaked-password protection must be enabled in Auth settings.
> - AIC's actual intelligence/personality/orchestration has not started. The current work remains the pre-AIC foundation.
>
> The historical notes below are retained as an audit trail; any earlier function versions, account counts, proposal counts, or founder-identity warnings are superseded by this snapshot.
>
**Snapshot:** 2026-12-20  
**Scope:** Complete and verify the platform foundation up to the point immediately before AIC's actual intelligence/persona implementation. AIC's autonomous orchestration, personality, companion/avatar behavior, and specialist-agent runtime are deliberately out of scope for this stage.

## Executive result

**The closed-beta web app is deployed, and its core backend foundation is substantially present. It is not yet ready to be described as a fully verified, multi-user beta.** The latest verified main commit `2e0178630e9207d954e29339ebf8eebc1b056ad1` passed the frontend workflow. The Pages deployment workflow also succeeded for this main commit.

Do not start AIC implementation until the founder setup and security blockers below are reviewed and the real multi-account flows have been tested.

## Verified deployment

- GitHub default branch: `main`.
- GitHub Pages app: https://brand0-di0.github.io/ai-central-/
- Latest AIC frontend workflow: success.
- Latest Pages build/deployment workflow: success (`50618787018`, commit `9dee384a47fc5d0dd8cca0169a69420da4d03a02`).
- Latest frontend checks: success (`50621709055`, Guardian deduplication commit `eb9eb07afa4fd7e96090eac18a1d4ae052acf6ec`).
- Latest Pages build/deployment: success (`50621708092`, same commit).
- Supabase project: `AI Central`, status `ACTIVE_HEALTHY`, region `eu-west-1`.
- Supabase migration history: 29 migrations present.
- Active Edge Functions: `ai-gateway`, `ai-chat`, `beta-admin`, and `system-guardian` (Guardian deployed at version 6 after proposal deduplication).
- The hourly Guardian cron job is active at `0 * * * *`.
- Private Storage buckets `aic-avatars` and `aic-dm-files` exist.
- The deployed database contains beta access/entitlement, profile, post, feedback, project, friendship, direct-message, server/channel, AI conversation, provider-connection, and Guardian tables.
- The deployed AI gateway contains adapters for OpenAI, Anthropic, Gemini, and OpenRouter, supports user-managed provider keys stored through Vault, and enforces a server-side rolling-hour usage reservation. This confirms deployed code, not a successful live provider request.
- `ai-gateway` was deployed as version 2 on 2026-12-20 after the Gemini API-key transport fix merged to `main`. The live source was retrieved and verified to use `x-goog-api-key` for Gemini model-catalog and generation requests, with no Gemini `?key=` URL. The deployed function SHA is `c4ad210e321c9c2e631b145b65c432d77e4be973a42d766f080af1ff62722384`.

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

### 2. Resolved Supabase RLS finding

The live table `private.profile_name_change_events` now has RLS enabled through migration `20261220110246_enable_rls_profile_name_change_events`. Inspection confirmed that the table has no client-role grants, no RLS policies, and no user-facing trigger. It remains inaccessible to direct client roles; no broad client policy was added. The post-change database check confirms `relrowsecurity = true`.

### 3. Remaining Supabase advisor findings

- Warning: leaked-password protection is disabled in Supabase Auth.
- Warning: `pg_net` is installed in the `public` schema.
- Informational: ten RLS-enabled tables have no client policies. Several are intentionally restricted to service-role/Edge Function access; verify each intended access path and keep them private.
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


## Latest Supabase permission and security audit (2026-12-20)

- The connected Supabase integration has the required project, database read/write, Edge Function read/write, and environment read/write scopes. A read-only project check and a live SQL read both succeeded.
- The beta-safe security migration `20261220112326_security_hardening_preserve_beta_access` was applied and verified. The four post/profile write policies still require `private.has_beta_access()`; the pending migration was corrected before execution because its earlier draft would have introduced permissive policies that omitted the beta gate.
- The two application Storage buckets are private. The seven inspected service-managed public tables have no direct `anon` or `authenticated` table privileges; their no-policy RLS state is intentional for Edge Function/service-role access and should not be weakened with broad client policies.
- Security advisor currently reports no critical findings. Remaining warnings are leaked-password protection disabled and `pg_net` in `public`. The ten RLS-enabled/no-policy findings are informational and include service-managed or private tables.
- Founder setup needs reconciliation: one Auth user exists, `public.aic_owner_identity` is empty, and the one `private.aic_founder_setup` row does not match an existing Auth user. The latest Guardian run on 2026-12-20 11:00 UTC is warning-only (one founder-setup warning, zero critical findings). The historical Guardian records include one older critical Auth-health finding from 2026-12-17; it is not present in the latest run. Do not guess or silently assign founder ownership.
- Migration source-of-truth drift remains: the database now has 29 migration records, while the GitHub migration directory has 26 files. Four database-applied migrations have no matching file in the repository: `aic_identity_foundation_and_creator_archive`, `aic_creator_archive_public_sharing`, `aic_creator_archive_policy_and_index_hardening`, and `enable_realtime_chat_messages`. The GitHub file `20261214000300_owner_private_allowlist.sql` has no matching migration-history record and describes an older private-schema design; the live implementation uses `public.aic_private_viewers` and a different `private.can_view_profile` function. Do not apply that file blindly. Several same-named migrations also have different version timestamps between GitHub and the live history.
- The live provider request is still untested. Provider secret values were not read or exposed during this audit.
- Guardian execution is healthy at the transport level: recent scheduled invocations returned HTTP 200, and the latest run checked all 19 required tables. The current founder-setup warning is the sole finding on each hourly scan.
- Guardian previously created a new `proposed` review item for every occurrence of a recurring finding. This was fixed in commit `eb9eb07afa4fd7e96090eac18a1d4ae052acf6ec`, passed the frontend/Edge Function type-check workflow, and was deployed to Supabase as `system-guardian` version 6. New hourly scans now keep one pending review item per recurring finding fingerprint; historical findings and the 67 existing pending proposals were intentionally left untouched. The next scheduled hourly scan is needed to verify the deduplication behavior against live execution.
- The migration-history discrepancy is not safe to auto-repair: the four database-recorded migration source files are absent from the current GitHub migration directory, and GitHub path history did not provide recoverable copies. The live schema and policies were inspected instead; no guessed migration SQL or migration-history edits were applied.

## Follow-up verification (2026-12-20)

- The recurring Guardian proposal-deduplication behavior has now been observed in live hourly runs. The latest five hourly runs completed with one warning, zero critical findings, 19 checked tables, zero new proposals, and one deduplicated proposal each. The founder-identity warning remains the only finding.
- The historical pending proposal set still contains 66 entries with the same `founder-owner-secret` fingerprint. These are legacy records; the latest runs did not create additional proposals. They have not been deleted or rewritten.
- Supabase's current issue scan reports no critical findings. The remaining warnings are leaked-password protection disabled and `pg_net` installed in `public`; ten RLS-enabled/no-policy findings remain informational and include service-managed/private tables. Do not add broad client policies to silence these findings.
- Gemini API-key transport hardening has been merged into GitHub `main` (commit `7489731d8cc91fcdc9092dcf82d52f8581ee91ae`): model-catalog and generation requests now use Google's `x-goog-api-key` header, and a regression assertion rejects Gemini API keys in request URLs. The pull-request CI check passed.
- **Deployment verified:** the Gemini API-key transport fix is now live in Supabase `ai-gateway` version 2. A fresh `get_edge_function` read confirmed the deployed source contains `x-goog-api-key` and no Gemini `?key=` URL. The live function hash is recorded above.
- PRs #5, #6, and #7 are merged. The latest `main` commit `2e0178630e9207d954e29339ebf8eebc1b056ad1` has a successful frontend workflow, and its Pages deployment workflow completed successfully.

## Stop point

The requested stop point is immediately before AIC implementation. Do not begin the AIC brain, personality, agent network, avatar runtime, or autonomous capabilities until the founder and product-design review is complete.

The beta foundation is deployed; the outstanding tasks are security review, founder configuration, provider verification, and multi-account end-to-end testing. A successful GitHub build alone does not clear these blockers.


## Final technical verification (2026-12-20)

- Re-read the live Supabase Edge Function inventory: `ai-gateway` is ACTIVE at version 2; `ai-chat` is ACTIVE at version 5; `beta-admin` is ACTIVE at version 4; `system-guardian` is ACTIVE at version 6.
- Re-deployed and then re-read `ai-gateway` version 2. Its deployed source hash is `c4ad210e321c9c2e631b145b65c432d77e4be973a42d766f080af1ff62722384`. Gemini model discovery and generation both pass the API key in the `x-goog-api-key` header; the Gemini URL contains no API-key query parameter.
- The latest `main` frontend workflow for commit `2e0178630e9207d954e29339ebf8eebc1b056ad1` completed with `success`.
- Live Supabase migration history still contains 29 records. The repository contains 26 migration SQL files. Four applied migrations have no corresponding source file in the repository, while `20261214000300_owner_private_allowlist.sql` is an orphaned historical file whose design does not match the live implementation. This remains intentionally unrepaired: inventing historical SQL or editing migration history would risk schema drift and is not a safe automated action.
- A fresh Supabase security-advisor scan reports no critical findings. The current warnings remain leaked-password protection disabled and `pg_net` in `public`; ten RLS-enabled/no-policy findings are informational. These settings and schema changes were not altered because they require careful owner-side configuration or a separately reviewed migration.
- The live provider call and two-account end-to-end tests remain unverified. The connected tools do not provide a safe substitute for a second independently authenticated tester session or a valid, eligible provider credential.


## Incremental beta feature delivery (2026-12-20)

- PR #11, `feat: add beta data portability and activate Design Studio entry`, is merged at `879f43d3ff188168f926fb7d13e9f54c5d277a13`.
- The `Verilerim` beta page now exports the signed-in user's profile, own posts/projects, AI conversations and messages, friendship records, and RLS-accessible direct conversations/messages. Any table read that is denied is reported in the export instead of silently omitted.
- The same page imports only validated local theme and Project Studio settings. It does not import database records, credentials, passwords, or auth tokens.
- The Design Studio navigation entry now opens the existing Project Studio and AI tool catalog instead of the generic placeholder.
- PR #11 frontend JavaScript/beta safeguards and all four Deno Edge Function typechecks passed in workflow run `50682415836`.
- Main-branch frontend and GitHub Pages deployment workflows for the merge commit were started; deployment is not considered verified until both runs finish successfully.
- This is a first incremental delivery, not a claim that the remaining beta feature set is complete.

## Maintainer follow-up after founder checklist merge (2026-12-20)

- PR #9, `docs: prepare founder setup and closed-beta handoff`, is merged. The mobile-friendly owner checklist is now in `docs/FOUNDER-SETUP-CLOSED-BETA-CHECKLIST.md`.
- PR #9's GitHub Actions run `50681691689` completed successfully. Its frontend-checks job passed inline JavaScript/beta safeguards and Deno type-checks for beta-admin, System Guardian, AI chat, and AI gateway.
- Merge commit: `796d3a2fa9a7effc531e1b43dcc597bbc5551919`.
- A fresh Supabase security-advisor scan at 2026-12-20 21:23 UTC still reports no critical findings. It reports the same two warnings (Auth leaked-password protection disabled; `pg_net` in `public`) and ten informational RLS-enabled/no-policy findings. No production database or Auth settings were changed during this follow-up.
- A fresh live Edge Function inventory confirms `ai-gateway` ACTIVE v2, `ai-chat` ACTIVE v5, `beta-admin` ACTIVE v4, and `system-guardian` ACTIVE v6.
- The PR #9 merge did not create a push-triggered workflow run in the first immediate query. The PR workflow itself is verified successful. Pages deployment for the merge commit has not yet been verified and must not be inferred from the earlier main commit.
- The exact founder-only steps and two-account/provider verification are in `docs/FOUNDER-SETUP-CLOSED-BETA-CHECKLIST.md`. The detailed pass/fail matrix is in `docs/CLOSED-BETA-TEST-MATRIX.md`.
- No AIC intelligence/persona/agent runtime was started. The agreed stage boundary remains immediately before AIC implementation.
