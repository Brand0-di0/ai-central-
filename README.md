# AI Central (AI-C)

**AI-C**, platformun kısa adıdır. **AIC** ise platformun içindeki yapay zekâ asistanının adıdır. Arayüzde, dokümantasyonda ve teknik metinlerde bu iki ad birbirinin yerine kullanılmamalıdır.

AI Central is a mobile-first web application in a closed-beta stage. It currently provides account access, profiles, a community feed, beta administration, project listings, friend requests, and private one-to-one messaging.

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
- Community posts and private beta feedback.
- Project listing creation, browsing, filtering, and owner-only removal. Listings can display a price, but this does not collect money.
- AI Workspace parallel responses from up to three verified free models, with atomic rolling-hour quota reservations and private persistent conversation history.
- Private direct-message file attachments in a non-public Storage bucket, limited to 8 MB and JPEG/PNG/WebP/GIF/PDF/plain text.
- Hourly System Guardian scheduling through pg_cron + pg_net, with the schedule token stored in Supabase Vault and validated server-side.
- Friend search against visible public profiles.
- Friend request send, accept, decline, cancel, and remove flows.
- Private one-to-one conversations between accepted friends, with RLS-protected message history.
- Public beta community servers, self-join membership, owner-created servers, manager-controlled channels, and RLS-protected channel chat.
- Mobile-first themes and local appearance preferences.
- GitHub Actions checks for inline JavaScript syntax, beta safeguards, friend/messaging/server/avatar/Guardian wiring, and Edge Function type-checking.
- System Guardian read-only health scans, owner report dashboard, and approval/rejection records for review proposals.

## Manga Studio and private file vault

The feature branch adds a structured Manga Studio for per-user manga projects, synopsis/style notes, numbered page scripts, panel descriptions, database persistence, and JSON project export. It is a storyboarding and project-management workflow; it does not yet generate finished manga artwork automatically. The open-source TT_AutoManga/SwarmUI compute pipeline remains a separate deployment/integration task and requires its own GPU-backed service.

A private `aic-user-files` Storage bucket is defined for user-owned files up to 20 MB with an allowlist of image, PDF, text, JSON, and ZIP MIME types. Upload, signed-URL download, list, and delete controls are included. The bucket and Manga Studio tables require migration `20261218000300_aic_manga_and_private_file_vault.sql` to be applied before these screens can use the remote backend.

## Workflow marketplace

The feature branch includes a declarative workflow marketplace: users can publish prompt-based recipes, browse published recipes, install/uninstall them, and send an installed prompt to AI Workspace for review before sending. Marketplace entries store validated JSON prompt manifests only; arbitrary executable plugin code is not accepted or run in the browser. The feature requires migration `20261218000400_aic_workflow_marketplace.sql`. Server owners can also inspect member roles, promote members to admins, demote admins, and remove members through the owner-verified `aic_manage_server_member` database RPC. This feature requires migration `20261218000500_aic_server_member_management.sql`.

### Backup coverage update

The v2 backup now also exports Manga Studio projects/pages, workflows published by the account, workflow installs, and private file metadata. Same-account restore merges Manga Studio and workflow records using ownership checks and never deletes cloud records. Other social/chat records are still export-only; private file bytes are not included. Restore is therefore a safe partial restore, not a complete clone of every platform record.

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

Friendship and direct-message tables have RLS enabled. Public RPCs for friend requests and conversation creation run as SECURITY INVOKER; table policies enforce access. The Supabase security advisor currently reports only informational RLS-without-policy findings for the founder identity and private-viewer tables. Those tables intentionally have no client grants or policies.

## Founder account identity

The founder account `isimsizronin@gmail.com` is already bound to the locked `public.aic_owner_identity` row. The deployed `beta-admin` v5 and `system-guardian` v8 read the founder UUID from that table using the service role; no `AIC_OWNER_USER_ID` Edge Function secret or first-login bootstrap is required. The table has RLS enabled and no client-role read grants.

For the founder smoke test, sign in with the existing founder account and verify that the owner panel opens. A second test account is not required for the initial single-account checks; cross-account privacy, friend, and DM tests need an independent tester later.

Configure `OPENROUTER_API_KEY` only if live AI provider requests are to be enabled. The hourly Guardian schedule uses a separate token generated and stored inside Supabase Vault; it does not require a GitHub Actions secret. Do not share credentials in chat.

Never put a password, service-role key, or provider secret in this repository or in browser storage. Do not send credentials in chat. Follow the account provider's age and guardian-consent requirements.

## Not yet implemented

- The hourly Guardian cron job is active (`0 * * * *`). The latest verified run (2026-12-22 14:00 UTC) completed successfully: 19 tables checked, zero findings, zero warnings, and zero critical findings. Guardian v8 reads the locked founder identity from `public.aic_owner_identity`.
- Live AIC provider requests require `OPENROUTER_API_KEY` in Supabase Edge Function Secrets; no provider key is stored in the repository.

- Per-task context consent and official OAuth-based provider-account linking remain unimplemented. The current multi-provider gateway uses API credentials (user-managed keys in Supabase Vault or platform-managed Edge Function Secrets); this is not the same as connecting a consumer ChatGPT/Claude/Gemini subscription.
- File/media attachments in posts and server chat are not implemented. Private direct-message attachments are implemented in the backend and frontend, but still need an authenticated two-account end-to-end test.
- Automated owner notifications and execution of approved repair actions. Guardian currently performs read-only health checks and records findings/proposals; proposal approval records review only and never applies production changes. In-app notifications for friendship requests/acceptances, direct messages, and server messages are implemented in the feature branch and require the new `20261218000100_aic_in_app_notifications.sql` migration to be applied before use.
- User reporting actions for community posts and project listings are wired in the feature branch. The private `aic_content_reports` queue and `aic_moderation_audit` foundation are defined in `20261218000200_aic_reporting_moderation.sql`; this migration is not applied to the live database. The server member-management migration `20261218000500_aic_server_member_management.sql` is also pending deployment. Founder moderation list and review actions are now wired through the owner-verified `beta-admin` Edge Function in this feature branch; they remain untested against production until the moderation migration is reviewed and applied.
- Marketplace checkout, refunds, seller payouts, and any real-money transaction flow.
- Complete premium feature gating and entitlement management.
- Online presence and typing indicators. Realtime INSERT subscriptions are wired for direct and server chat; live end-to-end behavior still needs an authenticated two-account test. The notification inbox now subscribes to recipient-filtered Supabase Realtime inserts; the migration adds its table to `supabase_realtime`. Browser push notifications are not implemented.
- Cloud-wide data import/restore remains unimplemented. Verilerim supports paginated JSON export and safe restore of local theme/Design Studio preferences from a v2 backup belonging to the same signed-in account; cloud records and attachment bytes are not imported.

The AI Workspace intentionally does not generate fake model responses. A provider runtime must be configured securely before it can send requests to a real model. Consumer subscriptions do not automatically provide API access.

## Local creative and data tools

- Design Studio includes a browser-local cover and three-panel layout editor with PNG export. It does not call an image-generation provider.
- Verilerim exports the signed-in user's RLS-visible profile, posts, projects, friendships, beta feedback/access/entitlements, direct conversations/messages and attachment metadata, AI conversations/messages, joined server memberships/channels/messages, creator archive, plus local theme and project-studio preferences to a user-triggered paginated JSON backup. Private attachment file bytes and provider secrets are never included. No automatic upload is performed. A v2 JSON import can restore only local theme and Design Studio preferences after checking the signed-in account; it does not restore cloud records or private attachment bytes.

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
