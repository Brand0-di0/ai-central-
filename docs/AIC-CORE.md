# AIC Core Foundation

## Live deployment status — 2026-12-30 after rollout

- Live merge commit: `625b793db1ffecc529ff8ab8eb71a4975a164e8b`. PR #16 is merged; main frontend checks (run 422) and GitHub Pages deployment (run 251) succeeded for the merge.
- Live Edge Functions: `aic-core` v4 (JWT verification enabled), `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v2, `system-guardian` v18, and `beta-admin` v7.
- Deployed AIC foundations: distinct AIC identity and system prompt, selectable persona modes, opt-in private memory, task planning/execution for supported providers, specialist role profiles, model/tool catalogue, approval/audit records, report-only automations, consent-based screenshot analysis, browser speech input/output, and in-app server bot blueprints.
- The AIC orb has been fixed and deployed. It initializes after markup load, supports tap/long-press/drag, saves its position, and offers four configurable/reorderable quick-action slots. It is hidden until beta access is granted.
- Specialist profiles are modes/profiles, not independent autonomous agent runtimes. Tool catalog entries marked planned are not connected tools. Scheduled automations generate private reports only. Server bots respond to direct mentions when configured; they cannot enforce moderation.
- The AI gateway supports OpenAI, Anthropic, Gemini and OpenRouter adapters, plus private user-managed credential storage. A real provider response still requires a valid, eligible provider credential. No saved provider connection or successful live generation has been verified.
- Founder setup is still blocked: `private.aic_founder_setup` is `awaiting_verified_owner` and `public.aic_owner_identity` has no row. One confirmed Auth account exists, but its ownership must not be assumed. Owner-only administration and Guardian UI actions require the intended founder account to be verified and securely bound.
- Remaining beta gates: two-account privacy/messaging tests, a real provider-backed generation, founder bootstrap, Auth security review, and runtime tests of the new video/file/automation flows.

AI-Central is the platform; AIC (AI Central Intelligence) is its native assistant and coordination layer.

## Included in this branch

- **AIC identity and operating rules:** distinct AIC identity, context-aware tone, truthful capability claims, privacy and explicit approval boundaries.
- **Provider orchestration:** existing single/parallel model routing remains in `ai-gateway`; opt-in user memories are added to model context only when the user enables memory.
- **Private memory:** per-user, RLS-protected memory settings and notes. Memory is off by default; notes are only saved on explicit user action. Users can review and clear notes even after disabling memory.
- **Task planning:** private task records, status tracking, optional specialist profile, and up to 12 plan steps. A task record is not an autonomous job runner.
- **Specialist profiles:** research, software, creative, project coordination, and community profiles. Profiles marked planned are not independent running agents yet.
- **Tool catalog:** distinguishes integrations that are actually present from planned integrations. The model router and existing hourly Guardian are marked available; web research, code workspace, test runner, media generation, and bot execution remain planned.
- **Approval and audit:** owner-visible approval queue and audit history. Approving a request records a decision; it does not execute a production change.
- **AIC Workshop:** automation blueprints can be saved and structurally validated, but remain disabled drafts.
- **Server bot blueprints:** server owners/admins can save moderation, announcements, spam, profanity, FAQ, and welcome-bot designs. Blueprints are forced to remain disabled and require owner approval; no bot token or process is created.
- **AIC companion orb:** deployed tap/long-press/drag interactions, persisted position, and four configurable/reorderable quick actions; voice input/output where supported and consent-based screen capture for image-capable provider models.
- **System Guardian:** retains the existing hourly pg_cron trigger, adds owner-configurable scan intervals (1, 2, 3, 6, 12, or 24 hours), in-app founder alerts, and checks the new AIC tables.
- **Change history foundation:** records test evidence and rollback references. Git history provides the actual branch-level change history.

## Security model

- Memory is opt-in and user-scoped.
- User-owned memory and task data are protected by Row Level Security.
- Audit, change records, Guardian settings, and founder alerts are owner-only.
- Approval decisions are owner-only for platform-wide actions.
- Automation and bot blueprints cannot be activated by the client in this foundation.
- No arbitrary code execution, silent self-modification, production repair, or automatic deployment is enabled.

## Not live / dependencies

The AIC foundation and core frontend are deployed, but the following are not complete capabilities:

- Independent specialist-agent runtimes and true multi-agent delegation.
- Connected general web research, repository/code editing, automated test execution, and autonomous CI/code-change workflows.
- Production-safe code deployment, database backup orchestration, and automated rollback.
- External actions beyond explicitly implemented report-only automations and guarded server bot replies.
- Provider-approved OAuth/consumer-account linking where officially supported; API keys remain a separate user-managed credential route.
- Guardian external email/push/SMS delivery. Current alerts are in-app, and owner review depends on verified founder bootstrap.
- A dedicated native voice/video pipeline; current voice uses browser speech APIs.
- Real payment processing, checkout, refunds, seller payouts, and premium feature enforcement.

Provider-backed answers must never be simulated. A model catalogue response is not proof of a successful generation request. Follow provider account age, billing and guardian-consent requirements.

## Remaining verification checklist

1. Complete the intended founder account confirmation and secure one-time owner bootstrap.
2. Run the single-account browser smoke tests for the orb, persona settings, memory consent, tasks, workspace, screen analysis, server UI, and Guardian surfaces.
3. Run two-account isolation tests for memory, profiles, DMs, server membership, attachments, and notifications.
4. Verify one real provider-backed answer with an eligible credential, including usage reservation, private history, and secret non-exposure.
5. Test report-only automation behavior and concurrent worker claims; do not infer external automation from a stored report.
6. Re-run Guardian and Supabase security checks before admitting a wider beta cohort.

The live feature set is not equivalent to full autonomous AIC. All unsupported capabilities must remain clearly labelled and must not be claimed as executed.

Never put provider keys, service-role keys, session tokens, or Guardian secrets in this repository.
