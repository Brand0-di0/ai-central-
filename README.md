# AI Central (AI-C)

**AI-C**, platformun kısa adıdır. **AIC** ise platformun içindeki yapay zekâ asistanının adıdır. Arayüzde, dokümantasyonda ve teknik metinlerde bu iki ad birbirinin yerine kullanılmamalıdır.

AI Central is a mobile-first web application in a closed-beta stage. It currently provides account access, profiles, a community feed, beta administration, project listings, friend requests, and private one-to-one messaging.

## AI Workspace provider setup

The beta AI Workspace uses the OpenRouter-compatible chat API through the Supabase `ai-chat` Edge Function. The provider key is server-only and must never be placed in `index.html`, browser storage, or Git.

To activate it, the project administrator (or a parent/guardian where provider account terms require it) must configure the provider account in accordance with the provider's age and account requirements, then add this secret in Supabase Dashboard → Edge Functions → Secrets:

- Key: `OPENROUTER_API_KEY`
- Value: the provider API key

No key is included in the repository. After saving the secret, reopen AI Workspace and refresh the model list. The function only exposes models whose published prompt and completion prices are both zero, and applies a concurrency-safe 20-model-call-per-user rolling hourly limit. Multi-AI mode can run up to three selected free models in parallel; each model call counts separately. Provider free tiers can still have changing availability or rate limits.

The chat transcript is currently kept in page memory only and is not persisted to the AI-C database. Messages are sent to the selected model provider for processing. Do not send sensitive personal information. AI-C platformu yalnızca istek zamanlarını ve hesap kimliklerini hız sınırı uygulamak için saklar.

The AI chat runtime and model catalog are implemented and deployed, including single-model and parallel multi-model requests. Live provider use remains blocked until an authorized administrator configures `OPENROUTER_API_KEY` in Supabase Edge Function Secrets. The provider account must comply with the provider's age and guardian-consent requirements.

## Implemented foundation

- GitHub Pages source is configured on `main`.
- Supabase Auth email/password sign-in and beta-gated account creation.
- Server-verified founder identity and owner-only beta administration.
- Beta access grants/revocations and temporary Pro entitlement records.
- Profile editing, public/friends/private visibility, founder-only visibility allowlist, and private visibility-aware profile photo uploads.
- Server-side username and display-name change limits.
- Community posts and private beta feedback.
- Project listing creation, browsing, filtering, and owner-only removal. Listings can display a price, but this does not collect money.
- AI Workspace parallel responses from up to three verified free models, with atomic rolling-hour quota reservations.
- Friend search against visible public profiles.
- Friend request send, accept, decline, cancel, and remove flows.
- Private one-to-one conversations between accepted friends, with RLS-protected message history.
- Public beta community servers, self-join membership, owner-created servers, manager-controlled channels, and RLS-protected channel chat.
- Mobile-first themes and local appearance preferences.
- GitHub Actions checks for inline JavaScript syntax, beta safeguards, friend/messaging/server/avatar/Guardian wiring, and Edge Function type-checking.
- System Guardian read-only health scans, owner report dashboard, and approval/rejection records for review proposals.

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

Friendship and direct-message tables have RLS enabled. Public RPCs for friend requests and conversation creation run as SECURITY INVOKER; table policies enforce access. The Supabase security advisor currently reports only informational RLS-without-policy findings for the founder identity and private-viewer tables. Those tables intentionally have no client grants or policies.

## Founder account setup still required

1. Create the separate founder account through the AIC signup screen.
2. Confirm the email if Supabase Auth requires it.
3. Find that account's Auth UUID in Supabase Dashboard → Authentication → Users.
4. In Supabase Dashboard → Edge Functions → Secrets, set `AIC_OWNER_USER_ID` to that UUID.
5. Sign into AIC with that founder account so the server can initialize the immutable owner identity.
6. For hourly Guardian scans, set the same long random value as `AIC_GUARDIAN_CRON_SECRET` in Supabase Dashboard → Edge Functions → Secrets and GitHub repository → Settings → Secrets and variables → Actions. Do not share either secret in chat.

Never put a password, service-role key, or provider secret in this repository or in browser storage. Do not send credentials in chat. Follow the account provider's age and guardian-consent requirements.

## Not yet implemented

- The hourly Guardian workflow exists, but its latest scheduled run skipped the scan because `AIC_GUARDIAN_CRON_SECRET` is not configured in GitHub Actions. Configure the same secret in GitHub Actions and Supabase Edge Function Secrets to activate it.
- Live AIC provider requests require `OPENROUTER_API_KEY` in Supabase Edge Function Secrets; no provider key is stored in the repository.

- Per-task context consent and independent provider adapters beyond the current OpenRouter-compatible free-model path. The provider key is handled server-side through Supabase Edge Function Secrets.
- General file/media attachments in posts, direct messages, and server chat; profile photo storage is implemented.
- Automated owner notifications and execution of approved repair actions. Guardian currently performs read-only health checks and records findings/proposals; proposal approval records review only and never applies production changes.
- Marketplace checkout, refunds, seller payouts, and any real-money transaction flow.
- Complete premium feature gating and entitlement management.
- Online presence and typing indicators. Realtime INSERT subscriptions are now wired for direct and server chat; publication membership has been added, but live end-to-end behavior still needs an authenticated two-account test.
- Design Studio and data import/export.

The AI Workspace intentionally does not generate fake model responses. A provider runtime must be configured securely before it can send requests to a real model. Consumer subscriptions do not automatically provide API access.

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
