# AI Central — Pre-AIC Beta Readiness Report

> **Current verified snapshot — 2026-12-30 after rollout**
> - PR #16 is merged into production `main` as `625b793db1ffecc529ff8ab8eb71a4975a164e8b`.
> - Main frontend checks passed (run 422) and GitHub Pages deployment passed (run 251) for that merge commit.
> - The dedicated short-video feed, private server-channel file attachments, Guardian alert mark-read action, scheduled-worker claim hardening, and fixed/customizable AIC orb are live on main.
> - The server attachment migration is live as `20261230171720_aic_server_message_attachments`. Its private 8 MB bucket and attachment metadata table are present; table RLS is enabled, anonymous SELECT is denied, and the table is in Realtime.
> - Live Edge Functions: `aic-core` v4, `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v2, `system-guardian` v18, `beta-admin` v7.
> - Live Supabase inspection found 46 public tables and RLS enabled on all 46.
> - The latest Guardian run before v18 deployment (2026-12-30 17:00 UTC) checked 39 required tables / 26 RLS tables, with 0 critical findings and one founder-identity warning. The next scheduled run will include the new attachment table and bucket.
> - Founder setup is still blocked: one confirmed Auth account exists and has signed in before, but there are no profile rows, no beta-access grants, and no configured owner-identity row. The existing account must not be assumed to be the intended founder.
> - Separately, Supabase's security advisor still reports native leaked-password protection disabled. The frontend k-anonymity check is defense-in-depth only.
> - No eligible provider connection or real provider-backed generation has been verified; two-account privacy tests remain outstanding.
> - Migration source-history drift remains a blocker for future schema changes: 51 live records, 43 versioned repository SQL files, 9 missing applied source names, 9 timestamp mismatches, and one orphaned legacy file.
>
> Historical notes below are retained as an audit trail; the deployed state above is authoritative.

**Snapshot:** 2026-12-30 after main deployment  
**Scope:** Complete and verify the platform foundation up to the point immediately before AIC's actual intelligence/persona implementation. AIC's autonomous orchestration, personality, companion/avatar behavior, and specialist-agent runtime are deliberately out of scope for this stage.

## Executive result

**The core web app and backend are deployed, but AI-Central is not ready for wider beta.** The latest live project inspection confirms active services and a successful scheduled Guardian run, but the canonical founder identity is not initialized. The owner-only admin functions consequently cannot authorize an owner. The first founder sign-in, cross-account privacy tests, and live provider-generation test remain unverified.

Do not invite a wider beta cohort, claim the platform is fully operational, or begin the AIC intelligence/persona phase until the current release gates are cleared.

## Verified deployment

- Production repository: `Brand0-di0/ai-central-`, default branch `main`.
- GitHub Pages app: https://brand0-di0.github.io/ai-central-/
- Deployed merge commit: `625b793db1ffecc529ff8ab8eb71a4975a164e8b`.
- [AIC frontend checks](https://github.com/Brand0-di0/ai-central-/actions/runs/52800825520) run 422: success.
- [GitHub Pages deployment](https://github.com/Brand0-di0/ai-central-/actions/runs/52800824028) run 251: success.
- PR #16 is merged. Its short-video feed, private server-channel attachments, Guardian alert read controls, scheduled-worker concurrency guard, and AIC companion fixes are on main and deployed.
- Live Supabase project: AI Central, region `eu-west-1`, active.
- Live Edge Functions: `aic-core` v4, `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v2, `system-guardian` v18, and `beta-admin` v7.
- The server attachment migration is present in live migration history as `20261230171720_aic_server_message_attachments`. The repository source file is `20261230120000_aic_server_message_attachments.sql`.
- The `public.aic_server_message_attachments` table exists with RLS enabled. Anonymous SELECT is denied; authenticated SELECT/INSERT is granted and row policies enforce beta access, channel membership, sender ownership, and read-only channel restrictions.
- The `aic-server-files` bucket is private, capped at 8 MB, and uses an allowed MIME-type list. The attachment table is in the Supabase Realtime publication.
- 46 public tables are present and RLS is enabled on all 46. This confirms schema posture, not all runtime cross-account boundaries.
- The latest Guardian run before v18 deployment (2026-12-30 17:00 UTC) checked 39 required tables / 26 RLS tables and reported zero critical findings plus one founder-identity warning. The next scheduled run will include the new attachment table/bucket.
- Founder identity is not initialized; see the first-account blocker below.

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

### 5. Candidate rollout — deployed 2026-12-30

PR #16 is merged into `main`; GitHub Actions and GitHub Pages succeeded for merge commit `625b793db1ffecc529ff8ab8eb71a4975a164e8b`.

- The short-video feed, private server-channel attachment UI, Guardian mark-alerts-read feature, and worker compare-and-swap claim guard are live.
- Migration `20261230171720_aic_server_message_attachments` is applied. The new attachment table, RLS policies, private 8 MB bucket, MIME allowlist, and Realtime entry have been verified in the live database.
- Live `system-guardian` is v18 and `aic-automation-worker` is v2.
- Runtime tests for video likes/comments/reposts, uploads, read-only announcement attachment rejection, and concurrent worker claims are still pending. They must be run with real authenticated sessions; cross-user isolation requires two independent accounts.
- This rollout did not initialize the founder identity, add provider credentials, or enable payment/checkout.

### 6. Migration source-of-truth drift

A fresh comparison of the live Supabase migration history against the `main` branch's `supabase/migrations` directory found:

- 51 migration records in the live project and 43 versioned migration SQL files in the repository.
- 9 applied migration names have no matching source file in the repository.
- 9 same-named migration sources use a different version number than the live migration record, including the new attachment migration whose source timestamp differs from its applied timestamp.
- The repository contains an orphaned `20261214000300_owner_private_allowlist.sql` file whose design does not match the current live implementation.
- The attachment migration has already been applied successfully and verified. The source-history discrepancy remains a blocker for any future schema push/replay.

Do not use a blind `supabase db push`, replay missing historical migrations, fabricate replacement SQL, or edit the migration-history table to silence the mismatch. Reconcile the actual live schema, historical migration source, and repository versioning in a separate reviewed process.

### 7. Other unresolved release gates

PR #16 remains draft/unmerged. Before rollout:

- Review and apply `20261230120000_aic_server_message_attachments` to an isolated development project first.
- Verify table RLS, storage bucket privacy, MIME/size limits, member isolation, and read-only announcement restrictions.
- Deploy the branch versions of `aic-automation-worker` and `system-guardian` only after migration review.
- Confirm deployed function versions and run founder plus two-account browser tests.
- Merge/deploy the frontend only after schema and function dependencies are ready and production rollout is explicitly approved.

### 5. Candidate rollout — deployed 2026-12-30

PR #16 is merged into `main`; GitHub Actions and GitHub Pages succeeded for merge commit `625b793db1ffecc529ff8ab8eb71a4975a164e8b`.

- The short-video feed, private server-channel attachment UI, Guardian mark-alerts-read feature, and worker compare-and-swap claim guard are live.
- Migration `20261230171720_aic_server_message_attachments` is applied. The new attachment table, RLS policies, private 8 MB bucket, MIME allowlist, and Realtime entry have been verified in the live database.
- Live `system-guardian` is v18 and `aic-automation-worker` is v2.
- Runtime tests for video likes/comments/reposts, uploads, read-only announcement attachment rejection, and concurrent worker claims are still pending. They must be run with real authenticated sessions; cross-user isolation requires two independent accounts.
- This rollout did not initialize the founder identity, add provider credentials, or enable payment/checkout.

### 6. Migration source-of-truth drift

A fresh comparison of the live Supabase migration history against the `main` branch's `supabase/migrations` directory found:

- 51 migration records in the live project and 43 versioned migration SQL files in the repository.
- 9 applied migration names have no matching source file in the repository.
- 9 same-named migration sources use a different version number than the live migration record, including the new attachment migration whose source timestamp differs from its applied timestamp.
- The repository contains an orphaned `20261214000300_owner_private_allowlist.sql` file whose design does not match the current live implementation.
- The attachment migration has already been applied successfully and verified. The source-history discrepancy remains a blocker for any future schema push/replay.

Do not use a blind `supabase db push`, replay missing historical migrations, fabricate replacement SQL, or edit the migration-history table to silence the mismatch. Reconcile the actual live schema, historical migration source, and repository versioning in a separate reviewed process.

### 7. Other unresolved release gates

### 7. Other unresolved release gates

- Online presence and typing indicators still need end-to-end verification.
- Full Design Studio and complete data import/export remain incomplete.
- Public/server-channel attachment UI is not available on production main.
- Marketplace checkout, refunds, seller payouts, and real-money transactions remain intentionally disabled.
- No automatic production repair or external Guardian email/push/SMS delivery is implemented. Guardian remains report-only.

## Known incomplete or intentionally disabled areas

- AIC's deeper intelligence/personality orchestration, independent specialist runtime, autonomous external tool execution, and production code/deployment abilities remain incomplete. The compact AIC orb is live, with saved position, voice/screen/new-chat/page-help quick actions, and configurable slots.
- Per-task context consent and a complete scoped/revocable permission ledger.
- Guardian external email/push/SMS delivery and automatic production repair; in-app owner alerts are deployed but owner-only review requires the verified founder bootstrap.
- Short-video feed and private server-channel attachments are deployed; authenticated runtime tests still need to pass.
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
