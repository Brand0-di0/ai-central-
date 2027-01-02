# AI Central (AI-C)

**AI-C**, platformun kısa adıdır. **AIC** ise platformun içindeki yapay zekâ asistanının adıdır. Arayüzde, dokümantasyonda ve teknik metinlerde bu iki ad birbirinin yerine kullanılmamalıdır.

AI Central is a mobile-first web application in a closed-beta stage. It currently provides account access, profiles, a community feed, beta administration, project listings, friend requests, and private one-to-one messaging.

## Current deployment snapshot — 2027-01-02

This status was rechecked against the main branch, GitHub Actions, linked Supabase project, and deployed Edge Functions on 2027-01-02.

- Verified application baseline: [55a4035e7cdf0faaae3d21c4ac24797e7ff32a15](https://github.com/Brand0-di0/ai-central-/commit/55a4035e7cdf0faaae3d21c4ac24797e7ff32a15); later commits in this snapshot refresh documentation only.
- [AIC frontend checks](https://github.com/Brand0-di0/ai-central-/actions/runs/53092755614) and [GitHub Pages deployment](https://github.com/Brand0-di0/ai-central-/actions/runs/53092754791) both completed successfully for this exact commit on 2027-01-01 05:10 UTC. The public Pages URL could not be independently opened by the available web probe; workflow success is not represented as a browser smoke test.
- All six deployed Edge Functions are ACTIVE: aic-core v4, ai-gateway v7, ai-chat v6, aic-automation-worker v2, system-guardian v18, and beta-admin v7.
- Live database inspection: 46 public tables, RLS enabled on all 46; 52 migration records versus 44 versioned repository SQL files. Do not run blind migration replay or db push.
- Current counts: 1 Auth account, 1 profile, 1 active beta grant, 0 saved provider connections, and 1 public owner-identity row. The private founder setup record remains `awaiting_verified_owner`, with no owner binding or configured timestamp. The public owner row and private bootstrap record remain inconsistent; founder bootstrap is NOT VERIFIED.
- The latest Guardian result recorded in the existing evidence remains the 2027-01-01 05:00 UTC run: 0 critical findings, 0 warnings, 40 required tables and 26 RLS tables checked. No newer Guardian result was independently established in this run.
- Supabase security issues check completed and still reports native leaked-password protection disabled (warning; current plan limitation documented in the founder checklist).
- Independent two-account privacy tests and one real authorized provider-backed AI request remain outstanding. Do not mark the beta ready based on CI or deployment alone.
- All six deployed Edge Functions are ACTIVE: aic-core v4, ai-gateway v7, ai-chat v6, aic-automation-worker v2, system-guardian v18, and beta-admin v7.
- Supabase has 46 public tables and RLS is enabled on all 46. The migration ledger contains 52 records versus 44 versioned repository SQL files; do not run blind migration replay or db push.
- Current counts: 1 Auth account, 1 profile, 1 active beta grant, 0 saved provider connections, and 1 public owner-identity row. The separate private.aic_founder_setup record remains awaiting_verified_owner, with no owner_user_id or configured_at. This is a material inconsistency: deployed beta-admin v7 reads the public owner-identity row for authorization, while the private bootstrap record does not attest to a completed verified bootstrap. Do not alter the locked owner table or infer the reviewed bootstrap gate has passed.
- Latest Guardian run completed on 2027-01-01 05:00 UTC: 0 critical findings, 0 warnings, 40 required tables and 26 RLS tables checked.
- Independent two-account privacy tests and one real authorized provider-backed AI request remain outstanding. Supabase native leaked-password protection remains disabled on the current plan. Payments remain disabled.

See docs/AIC-CORE.md, docs/BETA-PRE-AIC-READINESS.md, and docs/CLOSED-BETA-TEST-MATRIX.md for the remaining release gates.

## Archived deployment notes — 2026-12-30

This status was checked against the live GitHub repository and linked Supabase project after the 2026-12-30 rollout.

- Production `main` now serves merge commit `625b793db1ffecc529ff8ab8eb71a4975a164e8b`. Pull request [#16 — Beta completion](https://github.com/Brand0-di0/ai-central-/pull/16) is merged.
- GitHub Actions passed for the merged `main` commit: [AIC frontend checks, run 422](https://github.com/Brand0-di0/ai-central-/actions/runs/52800825520) and [GitHub Pages deployment, run 251](https://github.com/Brand0-di0/ai-central-/actions/runs/52800824028).
- Live frontend features now include the dedicated short-video feed, private server-channel file attachments, Guardian alert read controls, and the repaired AIC companion orb with saved position and configurable quick actions.
- The server-attachment migration is applied in the live project as migration `20261230171720_aic_server_message_attachments`. Its source file is `20261230120000_aic_server_message_attachments.sql`; the live migration ledger uses a generated application timestamp.
- The new `public.aic_server_message_attachments` table has RLS enabled. Anonymous SELECT is denied; authenticated SELECT/INSERT is granted subject to member-scoped row policies. The `aic-server-files` bucket is private and capped at 8 MB. The attachment table is in Supabase Realtime.
- Live Edge Functions: `aic-core` v4, `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v2, `system-guardian` v18, and `beta-admin` v7.
- The database has 46 public tables and RLS is enabled on all 46. This confirms schema posture, not successful cross-account authorization tests.
- The latest Guardian scan recorded before v18 deployment (2026-12-30 17:00 UTC) checked 39 required tables and 26 RLS tables; it found 0 critical issues and 1 warning. That warning is the unconfigured verified founder identity. The next scheduled scan after v18 will include the newly monitored server-attachment table and bucket.
- Founder setup remains pending: one confirmed Auth account exists and has previously signed in, but there are still 0 profile rows, 0 beta-access grants, and 0 rows in `public.aic_owner_identity`. Do not assume the existing Auth account is the intended founder; the owner binding requires explicit account confirmation and the secure bootstrap.
- Supabase's separate security advisor still reports native leaked-password protection disabled. The frontend k-anonymity check is defense-in-depth, not a replacement for native server-side Auth protection.
- Migration source history still needs reconciliation before future schema rollout: 52 live migration records versus 44 versioned SQL files, including 9 missing applied sources, 9 same-named version mismatches, and an orphaned legacy `owner_private_allowlist` file. Do not run a blind `db push` or replay historical migrations.
- The wider beta is not yet cleared. Independent two-account privacy tests and one real provider-backed AI request remain outstanding. Payment and checkout remain disabled.

See [AIC Core status](docs/AIC-CORE.md), [Pre-AIC Beta Readiness Report](docs/BETA-PRE-AIC-READINESS.md), and [Closed Beta Test Matrix](docs/CLOSED-BETA-TEST-MATRIX.md) for the remaining test gates.

## Multi-provider AI gateway

The Supabase `ai-gateway` Edge Function supports direct OpenAI, Anthropic Claude, Google Gemini, and OpenRouter adapters. It exposes a unified model catalog, chat and up-to-three-model parallel requests, while retaining the atomic rolling-hour request reservation.

Two credential sources are supported:
- **Platform-managed:** configure `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, and/or `OPENROUTER_API_KEY` as Supabase Edge Function Secrets. Missing providers remain unavailable until configured.
- **User-managed (BYOK):** authenticated users can validate and save one credential per provider through `ai-gateway`. The function stores secrets with Supabase Vault and only returns connection metadata. The raw key is never returned to the browser or written to GitHub.

The `aic_user_provider_connections` table has RLS enabled and no client-role policies or grants. Only the service-role Edge Function can access the metadata and the three Vault RPC functions; anon and authenticated roles cannot execute those functions. The gateway supports `auto` source selection (user key first, platform key fallback), `user`, and `platform`.

API usage may incur provider charges. OpenRouter model discovery currently exposes only models whose published prompt and completion prices are both zero; direct provider catalogs may include billable models. The app does not promise free usage or unlimited quotas. Live requests still require valid provider credentials and provider account eligibility. Where provider terms require an adult account or guardian consent, the responsible adult must manage that connection.

## Provider account linking (separate from API keys)

AI Central's target billing model is user-authorized provider access: provider usage and billing must remain with the user's own provider account, not an AI Central platform key. This must not be represented as a generic "connect subscription" feature because each provider has different products and eligibility rules.

Current verified constraints (December 2026):

- **OpenAI / ChatGPT plan usage:** OpenAI's Sign in with ChatGPT can authorize eligible ChatGPT plans for AI requests in supported apps. The open-source token-sharing flow is documented for open-source/local clients. OpenAI says remotely hosted apps must complete its separate interest/approval path. AI Central currently runs as a remote GitHub Pages app, so ChatGPT plan inference is not enabled yet. Identity-only sign-in is not equivalent to plan usage.
- **Anthropic / Claude:** Claude Pro/Max/Team/Enterprise subscriptions cannot be linked through Anthropic Linked Billing. Linked Billing is a beta for eligible Claude Console organizations, and the third-party app must support the feature. This is Console/API billing, not consumer Claude subscription usage.
- **Google / Gemini:** Google documents OAuth for Gemini API requests using a user's Google Cloud project. API charges/quota are associated with that Cloud project; OAuth does not consume a Gemini Advanced consumer subscription.
- **OpenRouter:** OpenRouter documents a PKCE flow that creates a user-controlled API key. Its authorization-code creation endpoint itself requires an OpenRouter API credential, so the hosted AIC integration needs a reviewed app-registration/bootstrap design before it can be enabled. The existing secure BYOK route remains available as a separate API-key fallback.

Official references:
- OpenAI Sign in with ChatGPT: https://developers.openai.com/siwc/quickstart
- OpenAI open-source token sharing and hosted-app eligibility: https://developers.openai.com/siwc/token-sharing-open-source
- Anthropic Linked Billing: https://support.claude.com/en/articles/18467148-use-your-claude-platform-account-in-a-third-party-app
- Gemini API OAuth: https://ai.google.dev/gemini-api/docs/oauth
- OpenRouter OAuth PKCE: https://openrouter.ai/docs/api/api-reference/o-auth/create-auth-keys-code

Do not mark any provider as account-connected until its official authorization flow, consent scopes, secure token storage, refresh/revocation, provider billing attribution, and live end-to-end test are complete. Never silently substitute a platform-owned key for a user's account. The API-key/Vault flow below is only a separate fallback and does not equal a consumer subscription connection.

## AI Workspace provider setup

The beta AI Workspace uses the unified Supabase `ai-gateway` Edge Function. Provider credentials must never be placed in `index.html`, browser storage, or Git.

To activate platform-managed providers, an authorized project administrator must configure the corresponding secrets in Supabase Dashboard → Edge Functions → Secrets. No key is included in the repository. After saving secrets, reopen AI Workspace and refresh the model list. Multi-AI mode can run up to three selected models in parallel; each model call counts separately under the concurrency-safe 20-call-per-user rolling hourly limit.

The AI Workspace stores conversation titles and message transcripts in private, per-user Supabase tables protected by RLS. Messages are sent to the selected model provider for processing. Do not send sensitive personal information. AI-C also stores request timestamps and account identifiers for rate limiting.

The unified AI gateway is deployed. Live requests remain unavailable for any provider that has no platform key and no saved user key. The provider account must comply with the provider's age and guardian-consent requirements.

## Implemented foundation

- GitHub Pages source is configured on `main`.
- Supabase Auth email/password sign-in and beta-gated account creation.
- Server-verified owner-only beta administration; secure founder identity bootstrap is still pending.
- Beta access grants/revocations and temporary Pro entitlement records.
- Profile editing, public/friends/private visibility, founder-only visibility allowlist, and private visibility-aware profile photo uploads.
- Server-side username and display-name change limits.
- Community posts with likes, comments, follow actions, activity notifications, and private image/video uploads (50 MB per file; JPEG/PNG/WebP/GIF/MP4/WebM).
- A separate vertical short-video feed that reads existing community video posts and supports likes, comments, and reposts.
- Project listing creation, browsing, filtering, and owner-only removal. Listings can display a price, but this does not collect money.
- AI Workspace single/parallel responses from up to three selected models, with atomic rolling-hour quota reservations and private persistent conversation history; live provider requests require valid credentials and may incur provider charges.
- Private direct-message file attachments in a non-public Storage bucket, limited to 8 MB and JPEG/PNG/WebP/GIF/PDF/plain text.
- Private server-channel file attachments are live (8 MB; JPEG/PNG/WebP/GIF/PDF/plain text) with member-scoped RLS, private Storage and Realtime.
- Hourly System Guardian scheduling through pg_cron + pg_net, with the schedule token stored in Supabase Vault and validated server-side.
- Scheduled AIC report jobs use a compare-and-swap lease on their due timestamp to avoid duplicate processing by concurrent worker invocations.
- Friend search against visible public profiles.
- Friend request send, accept, decline, cancel, and remove flows.
- Private one-to-one conversations between accepted friends, with RLS-protected message history.
- Public beta community servers, self-join membership, owner-created servers, manager-controlled channels, and RLS-protected channel chat.
- Mobile-first themes and local appearance preferences.
- GitHub Actions checks for inline JavaScript syntax, beta safeguards, friend/messaging/server/avatar/Guardian wiring, and Edge Function type-checking.
- Generated Supabase database types committed at `supabase/database.types.ts`.
- AIC orb with tap/long-press/drag, saved screen position and four configurable quick-action slots (hidden before beta access).
- System Guardian v18 read-only health scans, owner report dashboard, RLS checks, attachment-storage monitoring and stale-proposal resolution. Owner controls require the verified founder bootstrap.

## Production database

The following migrations have been applied to the linked Supabase project (including the 2026-12-30 rollout):

- `beta_projects_foundation`
- `profile_ghost_mode`
- `founder_privacy_and_name_limits`
- `owner_immutability_and_name_limit_race`
- `friend_requests_and_direct_messages`
- `dm_activity_timestamp`
- `friendship_rpc_rls_hardening`
- `aic_foreign_key_indexes`
- `servers_channels_and_server_chat`
- `aic_servers_owner_index`
- `private_profile_avatar_storage`
- `system_guardian_monitoring_foundation`
- `guardian_proposal_indexes`
- `atomic_ai_usage_reservation`
- `add_persistent_ai_chat_history`
- `schedule_hourly_aic_guardian_securely`
- `add_private_dm_file_sharing`
- `secure_dm_attachment_message_creation`
- `index_dm_attachment_sender_fk`
- `aic_multi_provider_user_connections`
- `community_social_features_v1`
- `community_media_access_tightening_v1`
- `community_media_and_social_index_hardening`
- `guardian_rls_posture_check`
- `guardian_rls_rpc_api_exposure_fix`
- `guardian_auto_resolve_stale_proposals`
- `aic_server_message_attachments` (live ledger version `20261230171720`)
- `tighten_friendship_activity_client_privileges` (live ledger version `20261230172551`)

Friendship and direct-message tables have RLS enabled. Public RPCs for friend requests and conversation creation run as SECURITY INVOKER; table policies enforce access. The Supabase security advisor currently reports only informational RLS-without-policy findings for the founder identity and private-viewer tables. Those tables intentionally have no client grants or policies.

## Founder identity setup — pending verified-owner bootstrap

The live database does **not** currently contain the locked row in `public.aic_owner_identity`. The private setup record remains `awaiting_verified_owner` with no bound owner and no configured timestamp. This contradicts older status notes that described founder setup as completed; the live database is authoritative.

- Do not set an `AIC_OWNER_USER_ID` secret or assign an owner from an unverified account.
- Do not manually edit `public.aic_owner_identity` or bypass the verified-owner bootstrap.
- The deployed `beta-admin` v7 returns `owner_identity_not_configured` while the canonical owner row is absent. Owner-only operations in `system-guardian` are also unavailable until the verified binding exists.
- Complete the founder sign-in and verified-owner binding through the intended secure setup path, then verify that the owner-only admin and Guardian screens load.
- Keep passwords, service-role keys, provider secrets, and session tokens out of GitHub and chat. Never share credentials in issue reports.

The existing Auth record alone is not proof that the intended founder has completed sign-in, profile creation, beta access, or owner verification.

## Remaining beta readiness gaps

- **Founder bootstrap is blocked:** the live setup state is `awaiting_verified_owner`; `public.aic_owner_identity` has no row. One confirmed Auth account exists and has previously signed in, but there are 0 profile rows and 0 beta-access grants. Do not assume that account is the intended founder or bind it automatically.
- **First intended-owner confirmation and secure bootstrap:** confirm the intended owner account, then complete the reviewed one-time bootstrap. Owner-only beta admin, Guardian controls, and founder alerts remain unavailable until the canonical identity is initialized.
- **Auth leaked-password protection:** native Supabase protection is disabled. Supabase documents it as a Pro-plan-and-above feature; the app's Pwned Passwords k-anonymity check is defense-in-depth only and is not a server-enforced substitute.
- **Two-account tests are still required** for friendship, DMs, attachments, server membership, realtime messaging, beta grants/revocations, private profiles, and cross-account privacy. Do not simulate these with service-role SQL.
- **AI provider generation is unverified:** the gateway is deployed, but no live provider request has been proven. Configure credentials only through the approved secure flow and follow provider eligibility and guardian-consent rules. Never commit keys or store them in browser storage.
- **New video and server-file features are deployed:** the short-video feed, private server-channel attachments, Guardian alert read action, and automation-worker concurrency guard are live on main. Authenticated runtime tests remain pending. The attachment table is RLS-protected; the private server-file bucket is limited to 8 MB. The friendship daily-activity ledger now has no direct anon/authenticated table privileges and remains updated by its SECURITY DEFINER trigger.
- **Migration history requires reconciliation before future schema changes:** live Supabase has 52 migration records and the repository has 44 versioned SQL files. Nine applied migration names have no matching repository source, nine same-named migrations have different version numbers, and the old `owner_private_allowlist` file is orphaned. The attachment migration itself is already applied. Do not run a blind `db push` or replay historical migrations.
- **Guardian boundaries:** Guardian v18 is deployed and supports owner alert review, but owner UI depends on verified founder bootstrap. External email/push/SMS delivery and automatic production repair are not implemented. Guardian remains report-only.
- Online presence and typing indicators still need end-to-end verification. Full Design Studio and complete data import/export remain incomplete.
- The AIC companion orb is live, with saved position and configurable quick actions. Deeper AIC intelligence, independent specialist-agent runtimes, general web research, repository editing, autonomous external actions, and production deployment are not complete.
- Marketplace checkout, refunds, seller payouts, and real-money transactions remain disabled. Per-task context consent and a complete scoped/revocable permission ledger remain future work.

The AI Workspace must never generate fake model responses. Treat provider-backed generation as operational only after a real authorized provider request succeeds. Consumer AI subscriptions do not automatically provide API access.

## Deployment and verification

- Main repository: https://github.com/Brand0-di0/ai-central-
- App URL: https://brand0-di0.github.io/ai-central-/
- Supabase project ref: `tzbopbxjobrrlvdhaphf`

GitHub Actions is configured to run the AIC checks on pushes to `main` and on pull requests targeting `main`. A successful workflow run is required before treating a frontend change as validated. GitHub Pages may take a short time to publish a newly merged commit; check the live app after deployment.

## Development safety

- Keep secrets server-side. Never expose Supabase service-role keys in browser code.
- Keep RLS enabled on every browser-accessible table.
- Do not enable checkout or payouts until legal, provider, identity, and age requirements are properly satisfied.
- System Guardian must prepare recommendations and wait for explicit owner approval before changing production.
- Do not silently remove user content or production data.


## Subscription plans (closed-beta state)

- The plan catalog contains **Starter**, **Plus**, and **Ultra**. Plus is the middle tier and the intended post-beta thank-you gift for selected closed-beta testers.
- Plan metadata is stored in `public.aic_subscription_plans`; monthly TRY prices are configurable but intentionally unset until pricing is approved.
- All plan sales default to disabled. No checkout, recurring billing, or payment collection is enabled during beta.
- The owner-only `beta-admin` function can grant a time-limited Plus gift after a tester has active beta access, and can revoke that gift. The default gift duration is 365 days and is owner-configurable.
- AI Central plan entitlements describe platform features and limits only. They do not include third-party provider subscriptions or API usage charges; users continue to use their own authorized provider accounts/keys.


## Founder plan and account management

- Starter, Plus, and Ultra have a complete feature catalogue and draft platform-limit targets. Plus is the middle tier and the planned post-beta gift.
- Prices are intentionally unset and can be edited by the owner in the founder admin panel. Editing a price never enables sales.
- Sales remain disabled until checkout, subscription lifecycle, refunds, tax/invoice handling, and payment webhooks are implemented and tested.
- The owner-only beta-admin function serves and updates the plan catalogue; service-role credentials never reach the browser.
- The creator/publishing login `isimsizronin@gmail.com` is already the verified root owner identity in Supabase. The app can save its email/alias in a device-local account switcher. Passwords are never stored; switching requires the account password.
- Draft plan limits are design targets only until server-side quota enforcement is implemented and tested.


## Papara payment foundation — disabled by default

- Added a server-only payment order ledger, provider notification idempotency ledger, and provider activation state under the non-exposed `private` schema.
- RLS is enabled and direct table privileges are revoked from `PUBLIC`, `anon`, and `authenticated`; only `service_role` can access these records.
- Papara provider state is explicitly `enabled=false` and `environment=disabled`. This migration does not create a checkout, collect funds, or grant entitlements.
- Founder admin UI now shows the real integration status and the requirements still pending.
- Papara's published merchant integration guide says merchants create a payment first, receive an IPN, and must verify the payment with the provider API before acknowledging the notification. The eventual adapter must also implement idempotency, amount/currency/reference matching, expiry, cancellation/refund handling, and server-side entitlement activation.
- Do not enable live payments until the merchant account is approved, current API specifications and credentials are provided through secure server-side secrets, callback verification is implemented, and sandbox plus production smoke tests pass.
