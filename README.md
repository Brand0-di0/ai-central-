# AI Central

AI Central is a mobile-first web app. The current production preview is a small Supabase-backed community/profile prototype, not yet a complete AI platform.

## Current verified foundation

- GitHub Pages deployment from the `main` branch.
- Supabase project is active and reachable by its management connection.
- Existing frontend uses the Supabase publishable key (safe for browser use when RLS is correctly configured).
- Existing database tables: `public.profiles` and `public.posts`, both with RLS enabled.
- Existing frontend features: email/password sign-in, profile editing, community posts, theme selection.
- Feature-branch preview adds an invite-only beta landing and removes public self-registration from the UI. The beta gate expects server-enforced `beta_access` and `beta_entitlements` tables; these are not yet present in production, so this branch is not ready to merge or deploy as a secure closed beta.

## Not implemented yet

- AI chat/model runtime.
- Secure server-side AI provider integration.
- Direct messages, servers, file storage, Design Studio, and data import/export.
- Owner monitoring, scheduled health scans, and approval-based repair workflow.
- Real Pro feature entitlements; the current beta Pro label is only an expiry-aware display hook.

An AI model cannot be called merely because the frontend exists. A provider/runtime must be connected on the server side. Never put provider secret keys or Supabase service-role keys in `index.html`, local storage, or any public repository. Do not claim an AI response is real until a configured model has returned it.

## Branch implementation notes

- `docs/closed-beta-rollout.md`: proposed invite-only access, temporary Pro entitlements, and beta RLS.
- `docs/project-market-rollout.md`: proposed Project Market table, ownership rules, and beta-only RLS.
- `docs/ai-workspace-rollout.md`: secure AI chat/provider design, context permissions, and multi-agent consent.
- `scripts/check-inline-js.mjs`: lightweight frontend syntax and closed-beta safeguard checks, run by GitHub Actions.
- `supabase/functions/beta-admin/index.ts`: owner-only beta access and temporary Pro grant/revoke endpoint source; not deployed.
- The closed-beta landing and Account page expose a Beta Management panel only after the server confirms the signed-in owner; it supports beta/Pro grants and revocations for existing Auth users.
- `docs/beta-admin-operations.md`: owner workflow, required server secret, and deployment/test checklist.
- `docs/ai-workspace-rollout.md`: private conversation storage, provider credential boundaries, context grants, and multi-agent consent design.
- The Project Market UI supports browsing filters, publishing, safe external links, and owner-only listing removal once its table and policies are installed.

## Development safety

- Work on feature branches; do not push unreviewed changes to `main`.
- Production database changes require explicit owner approval.
- Never deploy a migration automatically from a code edit.
- Keep RLS enabled on every exposed table.
- Use Supabase publishable keys in browser code; keep secret/service-role keys server-side only.

## First audit findings

The linked Supabase project currently reports a warning that `public.rls_auto_enable()` is a SECURITY DEFINER function executable by `anon` and `authenticated`. It also reports RLS policy performance warnings and a missing index on `posts.user_id`.

A proposed hardening migration is in `supabase/migrations/20261213000100_security_hardening.sql`. It has **not** been applied to the live database.
