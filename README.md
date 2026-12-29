# AI Central (AI-C)

**AI-C**, platformun kısa adıdır. **AIC** ise platformun içindeki yapay zekâ asistanının adıdır. Arayüzde, dokümantasyonda ve teknik metinlerde bu iki ad birbirinin yerine kullanılmamalıdır.

AI Central is a mobile-first web application in a closed-beta stage. It currently provides account access, profiles, a community feed, beta administration, project listings, friend requests, and private one-to-one messaging.

## Current deployment snapshot — 2026-12-26

The closed-beta app, AIC core foundation, and backend services are deployed. The latest GitHub Pages deployment and AIC frontend-check workflow both succeeded for commit `a46d2152c7cc9f2e2594d036316b7cf59ec3383e`. Live Supabase functions currently include `aic-core` v4, `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v1, `system-guardian` v17, and `beta-admin` v7.

AIC now has a distinct system identity and operating rules, provider-backed persona modes, opt-in private memory, task planning and model-backed task execution, specialist profiles, a capability-accurate tool catalog, approval records, audit history, report-only automation, a draggable orb, browser speech input/output, consent-based screen analysis, and mention-triggered in-app server bots. The multi-provider gateway supports OpenAI, Anthropic, Gemini, and OpenRouter, subject to a valid user-owned or platform-managed provider credential and provider eligibility.

These capabilities must not be overstated: specialist profiles are not independent agent runtimes; AIC does not yet have general web research, repository/code editing, an automated test runner, autonomous external tool execution, or production repair/deployment. Scheduled automations generate private reports only. Server bots reply to direct mentions but cannot enforce moderation. Provider-backed features cannot be live-tested until an eligible provider connection is configured.

The wider beta is **not yet cleared**. Founder-session and two-account end-to-end tests, provider-generation tests, and remaining Auth/security checks still require verification. See [AIC Core status](docs/AIC-CORE.md), [Pre-AIC Beta Readiness Report](docs/BETA-PRE-AIC-READINESS.md), and [Closed Beta Test Matrix](docs/CLOSED-BETA-TEST-MATRIX.md).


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
- Server-verified founder identity and owner-only beta administration.
- Beta access grants/revocations and temporary Pro entitlement records.
- Profile editing, public/friends/private visibility, founder-only visibility allowlist, and private visibility-aware profile photo uploads.
- Server-side username and display-name change limits.
- Community posts with likes, comments, follow actions, activity notifications, and private image/video uploads (50 MB per file; JPEG/PNG/WebP/GIF/MP4/WebM).
- A separate vertical short-video feed that reads existing community video posts and supports likes, comments, and reposts.
- Project listing creation, browsing, filtering, and owner-only removal. Listings can display a price, but this does not collect money.
- AI Workspace parallel responses from up to three verified free models, with atomic rolling-hour quota reservations and private persistent conversation history.
- Private direct-message file attachments in a non-public Storage bucket, limited to 8 MB and JPEG/PNG/WebP/GIF/PDF/plain text.
- Private server-channel file attachments (8 MB; JPEG/PNG/WebP/GIF/PDF/plain text) are implemented on the functional-completion branch with member-scoped RLS; apply the new migration before deploying the frontend.
- Hourly System Guardian scheduling through pg_cron + pg_net, with the schedule token stored in Supabase Vault and validated server-side.
- Scheduled AIC report jobs use a compare-and-swap lease on their due timestamp to avoid duplicate processing by concurrent worker invocations.
- Friend search against visible public profiles.
- Friend request send, accept, decline, cancel, and remove flows.
- Private one-to-one conversations between accepted friends, with RLS-protected message history.
- Public beta community servers, self-join membership, owner-created servers, manager-controlled channels, and RLS-protected channel chat.
- Mobile-first themes and local appearance preferences.
- GitHub Actions checks for inline JavaScript syntax, beta safeguards, friend/messaging/server/avatar/Guardian wiring, and Edge Function type-checking.
- Generated Supabase database types committed at `supabase/database.types.ts`.
- System Guardian v15 read-only health scans, owner report dashboard, RLS checks across the 26 currently deployed public tables; the server-attachment migration adds the 27th monitored table after rollout, and automatic resolution of stale proposals after clean scans.

## Production database

The following migrations have been applied to the linked Supabase project:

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

Friendship and direct-message tables have RLS enabled. Public RPCs for friend requests and conversation creation run as SECURITY INVOKER; table policies enforce access. The Supabase security advisor currently reports only informational RLS-without-policy findings for the founder identity and private-viewer tables. Those tables intentionally have no client grants or policies.

## Founder identity setup — completed

The founder account is already verified and bound to the single locked row in `public.aic_owner_identity`. The deployed `beta-admin` v5 and `system-guardian` v14 functions use this canonical database identity.

- Do not create or set an `AIC_OWNER_USER_ID` secret; it is no longer required.
- Do not edit `public.aic_owner_identity` manually.
- The founder account already has permanent beta access.
- The remaining founder-side check is to sign in and confirm the owner-only admin screen loads.

Never put a password, service-role key, or provider secret in this repository or in browser storage. Do not send credentials in chat. Follow the account provider's age and guardian-consent requirements.

## Remaining beta readiness gaps

- Founder identity is configured: the live database has one locked `aic_owner_identity` row and deployed `beta-admin` v5 / `system-guardian` v14 use it. Owner-only UI still needs a founder-session runtime smoke test; do not add an `AIC_OWNER_USER_ID` secret.
- The community media metadata pair is enforced by a database constraint, missing social foreign-key/media-path indexes are present, and Guardian now verifies RLS across all 26 monitored public tables. The latest scan completed with zero critical findings. The `pg_net` extension was safely re-created under the `extensions` schema using Supabase's documented drop/recreate path; its six stored responses were preserved, and the hourly Guardian cron job was recreated and verified active. The remaining Auth warning is leaked-password protection: Supabase Free cannot enable the native HaveIBeenPwned check. Beta signup now adds client-side Pwned Passwords k-anonymity screening, an 8-character minimum, and mixed-character requirements. This app-side check is defense-in-depth only and can be bypassed by direct Auth API calls; it does not replace Supabase's native server-side protection. A live privilege audit confirmed that the ten RLS-protected founder, Guardian, provider-secret, and usage tables have no `PUBLIC`, `anon`, or `authenticated` table grants; their no-policy lint findings are intentional and do not expose them to client roles.
- Supabase Auth native leaked-password protection remains disabled due to the Free-plan restriction. The app-side signup check is defense-in-depth, not a server-enforced substitute; set the native minimum password length and complexity in Auth settings before wider onboarding.
- Only one Auth account currently exists, so friendship, direct messages, attachments, server membership, realtime messaging, beta grants/revocations, and privacy boundaries still need authenticated two-account end-to-end tests.
- The multi-provider AI gateway is deployed, but there are currently zero saved user-provider connections and no platform provider keys configured in Vault. A successful live provider request has not been verified. Configure provider credentials only through approved server-side secrets or the secure user BYOK flow; never commit keys or put them in browser storage.
- Public posts support private image/video media. Server-channel attachments are implemented in the functional-completion branch and require its migration to be applied before becoming live. Private direct-message attachments exist in code and storage but still need a two-account authorization test.
- Guardian creates in-app owner alerts when a scan finds issues, lists them in the founder panel, and now supports marking them read. External email/push/SMS delivery and repair execution are not implemented. Guardian remains read-only: it records proposals and marks stale proposals resolved after clean scans; it never applies production changes.
- Online presence and typing indicators need end-to-end verification. Full Design Studio and data import/export remain incomplete.
- Marketplace checkout, refunds, seller payouts, and real-money transactions are intentionally disabled.
- Per-task context consent and a complete scoped/revocable permission ledger remain future work.
- AIC's actual intelligence, personality, orchestration, specialist agents, and companion/avatar runtime have deliberately not started. The AI gateway is infrastructure, not the finished AIC assistant.

The AI Workspace must never generate fake model responses. Treat it as operational only after a real authorized provider request succeeds. Consumer subscriptions do not automatically provide API access.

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
