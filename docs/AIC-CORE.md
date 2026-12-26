# AIC Core Foundation

## Live deployment status (2026-12-26)

- The additive migrations `aic_core_foundation` and `aic_core_rls_hardening` are present in the live AI-Central Supabase project.
- Live Edge Functions: `aic-core` v4 (JWT verification enabled), `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v1, and `system-guardian` v17.
- The AIC frontend is present in the `main` branch. GitHub Pages deployment and the AIC frontend-check workflow both succeeded for commit `a46d2152c7cc9f2e2594d036316b7cf59ec3383e` on 2026-12-26.
- Implemented and deployed: AIC identity/persona rules, opt-in private memory, task planning and provider-backed task execution, specialist profiles, tool catalog, approval/audit records, report-only automations, draggable orb, browser speech I/O, consent-based screenshot analysis, and mention-triggered in-app server bots.
- Runtime constraints: specialist profiles are modes/profiles, not independent agents; tool catalog entries marked planned are not connected tools; automations generate reports only; server bots reply to direct mentions and cannot perform moderation enforcement; no general web research, repository editing, arbitrary code execution, production repair, or autonomous deployment is enabled.
- Live provider generation still requires an eligible user-owned or platform-managed provider credential. No provider credential was exposed or tested during this review.
- Remaining release gates: authenticated founder-session smoke test, two-account end-to-end testing, live provider-generation test, and remaining Auth/security review. Do not declare the wider beta ready until these pass.

This branch prepares the next AIC layer for AI-Central. AI-Central is the platform; AIC (AI Central Intelligence) is its native assistant and coordination layer.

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
- **Draggable AIC orb:** quick access, long-press shortcuts, browser speech input/output where supported, and consent-based screen capture for image-capable provider models.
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

This is a development branch, not a live deployment. The migration and Edge Functions must be reviewed and deployed before the new panels can work on the live site.

The current project check found **zero user provider connections**. Real model replies therefore cannot be validated until a supported provider connection is configured. Consumer ChatGPT/Claude/Gemini subscriptions do not automatically grant API access.

The following remain future integrations, not completed features:
- independent specialist-agent execution and delegation;
- connected web research, repository editing, automated tests, and CI;
- production-safe code deployment, database backup orchestration, and automated rollback;
- live automation scheduling/execution;
- actual server bot hosting, tokens, and runtime permissions;
- provider-approved OAuth/consumer-account linking where officially supported;
- push/email notifications (the current Guardian alert is in-app);
- a dedicated native voice/video pipeline (current voice uses browser speech APIs).

## Review and deployment checklist

1. Review the migration and RLS policies.
2. Apply the migration in a development environment first.
3. Deploy `aic-core` with JWT verification enabled.
4. Deploy the updated `ai-gateway` and `system-guardian`.
5. Run authenticated checks for memory consent, cross-user isolation, tasks, approvals, automation drafts, bot permissions, screen analysis, and Guardian schedules.
6. Only merge/deploy to the live beta after those checks pass and the owner explicitly approves the production rollout.

Never put provider keys, service-role keys, session tokens, or Guardian secrets in this repository.
