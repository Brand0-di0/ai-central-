# AI Central — Pre-AIC Beta Readiness Report

> **Current verified snapshot — 2026-12-30 (supersedes older dated notes below)**
> - Production `main` remains at `e353497b730d9b2d0121a311baed3e7ccadf82a9`; the last successful GitHub Pages deployment and main-branch frontend check were on 2026-12-26.
> - PR #16, `Beta completion: short videos, server attachments, Guardian alerts and AIC reliability`, remains draft/unmerged. Its candidate branch is 27 commits ahead of main. The latest candidate frontend/Deno check passed on 2026-12-30.
> - Live Edge Functions: `aic-core` v4, `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v1, `system-guardian` v17, and `beta-admin` v7.
> - The live database has 45 public tables and RLS is enabled on all 45. Guardian's latest run (2026-12-30 16:00 UTC) checked 39 required tables and 26 RLS tables; it completed with zero critical findings and one warning.
> - The Guardian warning is the missing verified founder identity. The private setup row remains `awaiting_verified_owner`, and `public.aic_owner_identity` has no configured row. The first founder app sign-in and secure owner bootstrap remain outstanding; owner-only admin routes cannot be considered operational.
> - Separately, the Supabase security advisor reports native leaked-password protection disabled. Supabase documents that feature as available on Pro and above; the frontend k-anonymity check is defense-in-depth, not a server-side substitute.
> - The short-video feed, private server-channel attachments, Guardian mark-read action, and scheduled-worker claim hardening are on PR #16 only. The candidate server-attachment migration and updated `aic-automation-worker` / `system-guardian` functions are not live.
> - No saved provider connection or real provider-backed generation has been verified. Two-account privacy and messaging tests are also outstanding.
> - AIC's full intelligence, personality, orchestration, specialist runtime, and companion/avatar behavior remain out of scope until the beta foundation and owner-side verification gates are cleared.
>
> The historical notes below are retained as an audit trail; current live status is defined by this snapshot and the [Closed-Beta Test Matrix](CLOSED-BETA-TEST-MATRIX.md).

**Snapshot:** 2026-12-30 (current verified summary follows; dated audit notes below are historical)  
**Scope:** Complete and verify the platform foundation up to the point immediately before AIC's actual intelligence/persona implementation. AIC's autonomous orchestration, personality, companion/avatar behavior, and specialist-agent runtime are deliberately out of scope for this stage.

## Executive result

**The core web app and backend are deployed, but AI-Central is not ready for wider beta.** The latest live project inspection confirms active services and a successful scheduled Guardian run, but the canonical founder identity is not initialized. The owner-only admin functions consequently cannot authorize an owner. The first founder sign-in, cross-account privacy tests, and live provider-generation test remain unverified.

Do not invite a wider beta cohort, claim the platform is fully operational, or begin the AIC intelligence/persona phase until the current release gates are cleared.

## Verified deployment

- Production repository: `Brand0-di0/ai-central-`, default branch `main`.
- GitHub Pages app: https://brand0-di0.github.io/ai-central-/
- Production main commit: `e353497b730d9b2d0121a311baed3e7ccadf82a9`; last confirmed Pages deployment and main frontend checks passed on 2026-12-26.
- Candidate PR: [#16](https://github.com/Brand0-di0/ai-central-/pull/16), draft/unmerged, 27 commits ahead of main. Candidate frontend and Edge Function type-check passed on 2026-12-30.
- Supabase project: AI Central, region `eu-west-1`, active.
- Active Edge Functions: `aic-core` v4, `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v1, `system-guardian` v17, and `beta-admin` v7.
- 45 public tables are present and all 45 have RLS enabled. This is schema evidence, not proof that every cross-account policy behaves correctly.
- The latest Guardian scan (2026-12-30 16:00 UTC) checked 39 required tables and 26 RLS tables; status `warning`, 0 critical findings, 1 warning. The finding is `founder-owner-identity`.
- Supabase's separate security-advisor warning reports native leaked-password protection disabled.
- PR #16's short-video UI, private server-attachment migration, Guardian alert mark-read, and worker claim changes are not deployed. The new migration is absent from live migration history, and the live worker/Guardian versions remain v1/v17.
- The deployed AI gateway contains OpenAI, Anthropic, Gemini, and OpenRouter adapters plus a secure user-managed credential path. This confirms implementation, not a successful live provider request.
- The live database's founder setup record is `awaiting_verified_owner`; the canonical `public.aic_owner_identity` row is absent. See the founder checklist before any owner-only action.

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

### 1. First founder account and secure owner bootstrap

Live checks found:

- `private.aic_founder_setup.setup_status = awaiting_verified_owner`.
- No configured row exists in `public.aic_owner_identity`.
- The live `beta-admin` v7 checks that locked owner row and returns `owner_identity_not_configured` while it is absent.
- Owner-only operations in `system-guardian` are likewise unavailable until the canonical owner identity is initialized.
- The first real founder sign-in/account flow has not been verified in the app.

Complete the first founder sign-in using the intended account, verify the email if requested, then use a reviewed one-time secure bootstrap. Do not guess which Auth user is the owner, create an `AIC_OWNER_USER_ID` secret, or edit the locked identity table manually. Do not share passwords, verification codes, session tokens, or UUIDs in chat.

### 2. Auth security warning and plan limitation

- Supabase's security advisor reports native leaked-password protection disabled.
- Supabase documentation states native leaked-password protection is available on Pro and above. The app-side Pwned Passwords k-anonymity check is defense-in-depth only; it does not replace server-side Auth enforcement.
- Do not change billing or upgrade the project automatically. Record the limitation or obtain a separate owner decision.

### 3. Real multi-user testing is still missing

The current project has not passed two independent authenticated browser sessions. The following remain blocked until independent tester sessions are available:

- Friend request lifecycle and private DM authorization.
- DM and server attachment read/write isolation.
- Server membership, channel messaging, and realtime delivery.
- Beta access grant/revoke behavior for an ordinary tester.
- Profile visibility and private-viewer behavior across accounts.
- Short-video comments/likes/reposts across accounts after candidate deployment.

Do not use service-role SQL or impersonation as evidence of client isolation.

### 4. Provider live test is still required

No saved user-provider connection or successful live provider generation has been verified. Before calling AI Workspace operational, test one real request through the approved credential flow and verify the selected provider/model, private conversation history, quota enforcement, honest provider errors, and absence of secrets in browser storage/logs/GitHub. Follow provider eligibility and guardian-consent requirements. Consumer subscriptions must not be represented as API access unless the provider supports that exact flow.

### 5. Candidate rollout is not production-ready

PR #16 remains draft/unmerged. Before rollout:

- Review and apply `20261230120000_aic_server_message_attachments` to an isolated development project first.
- Verify table RLS, storage bucket privacy, MIME/size limits, member isolation, and read-only announcement restrictions.
- Deploy the branch versions of `aic-automation-worker` and `system-guardian` only after migration review.
- Confirm deployed function versions and run founder plus two-account browser tests.
- Merge/deploy the frontend only after schema and function dependencies are ready and production rollout is explicitly approved.

### 6. Migration source-of-truth drift

A fresh comparison of the live Supabase migration history against the candidate branch's `supabase/migrations` directory found:

- 50 migration records in the live project and 43 versioned migration SQL files in the repository.
- 9 applied migration names have no matching source file in the repository.
- 8 same-named migration sources use a different version number than the live migration record.
- The repository contains an orphaned `20261214000300_owner_private_allowlist.sql` file whose design does not match the current live implementation.
- The candidate `20261230120000_aic_server_message_attachments.sql` is intentionally not applied yet.

This is a release blocker for further schema rollout. Do not use a blind `supabase db push`, replay missing historical migrations, fabricate replacement SQL, or edit the migration-history table to silence the mismatch. Reconcile the actual live schema, historical migration source, and repository versioning in a separate reviewed process before applying the candidate attachment migration.

### 7. Other unresolved release gates

- Online presence and typing indicators still need end-to-end verification.
- Full Design Studio and complete data import/export remain incomplete.
- Public/server-channel attachment UI is not available on production main.
- Marketplace checkout, refunds, seller payouts, and real-money transactions remain intentionally disabled.
- No automatic production repair or external Guardian email/push/SMS delivery is implemented. Guardian remains report-only.

## Known incomplete or intentionally disabled areas

- AIC's actual intelligence/personality/orchestration, specialist runtime, companion/avatar behavior, and autonomous tool execution: **not started in this stage**.
- Per-task context consent and a complete scoped/revocable permission ledger.
- Guardian external email/push/SMS delivery and automatic production repair; in-app owner alerts remain dependent on the verified owner bootstrap.
- Short-video feed and private server-channel attachments are implemented on PR #16's candidate branch but are not deployed.
- Online presence and typing indicators need end-to-end verification.
- Full Design Studio and complete data import/export.
- Marketplace checkout, refunds, seller payouts, and real-money transactions remain disabled.
- Complete premium feature enforcement beyond the current temporary entitlement records.

The AI Workspace must not generate fake model responses. Treat it as operational only after a real authorized provider request succeeds.

## Historical audit trail — superseded by the 2026-12-30 snapshot

### Latest Supabase permission and security audit (2026-12-20)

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
