# Founder setup and closed-beta handoff

This guide contains only steps that require the founder's own Supabase account, provider account, or independent browser session. It does not authorize production changes beyond the specific settings described.

## Before starting

- Open the AI Central Supabase project in the dashboard.
- Do not paste database passwords, service-role keys, provider API keys, access tokens, or recovery codes into ChatGPT, GitHub issues, screenshots, or chat.
- Use a password manager for secrets.
- If a provider's terms require an adult account holder, have a parent or guardian handle that provider account. Do not falsify age or bypass eligibility rules.

## 1. Founder identity — already configured

The founder Auth account has already been verified and bound to the single locked row in `public.aic_owner_identity`. The deployed `beta-admin` v5 and `system-guardian` v14 functions read this canonical database identity using the service role.

- Do not create or set an `AIC_OWNER_USER_ID` secret; it is no longer required by the deployed functions.
- Do not edit `public.aic_owner_identity` manually.
- The founder account already has permanent beta access. There is currently one Auth account and no saved user-provider connections.

**Verification performed by the maintainer:** the owner row matches the existing confirmed founder Auth user; client roles cannot read the owner identity table; beta-admin v5 and Guardian v14 are active. The latest live Guardian scan checked 26 tables and all 26 had RLS enabled. It completed with zero findings and resolved 68 stale review proposals without changing production settings.

## 2. Founder admin verification

1. Sign in to AI Central using the existing founder account.
2. Open the beta/admin area, if visible.
3. Confirm owner-only controls load.
4. Do not grant owner/admin access to any other account.

**Verification:** maintainer will review server-side owner checks and any safe test result. Do not send passwords, tokens, or UUIDs.

## 3. Enable leaked-password protection

Purpose: improve password security for Supabase Auth.

1. In the project dashboard, open **Authentication** and locate the password/security protection settings.
2. Find **Leaked password protection** (the exact section name can vary by dashboard version).
3. Enable it and save.
4. Do not change minimum password length, password requirements, email confirmation, redirect URLs, or other Auth settings as part of this task.

**Verification:** return to the setting and confirm leaked-password protection is enabled. If the setting is unavailable on the current plan, stop and report the exact message; do not change plans or enable unrelated options.

## 4. Use the existing founder account for initial smoke tests

A second account is not required for the initial single-account checks. Use the existing founder account to verify:

- Sign-in, sign-out, beta gate, and mobile navigation.
- Profile editing and appearance preferences.
- AI workspace screens and saved conversation UI (without claiming a live provider test).
- Community, project, server, and messaging screens where the founder account has access.
- Owner-only beta administration.

Cross-account privacy, friend requests, DM isolation, and server membership tests remain **deferred** until a genuinely separate tester session is available. A SQL/service-role simulation is not a substitute for independent client sessions. Do not create a second account solely to complete the initial smoke test.

## 5. Prepare a provider connection test

Current state: the provider gateway is deployed, but there are zero saved user-provider connections and no platform provider API keys in Vault. The only Vault secret is the Guardian cron secret. A real generation test remains blocked until an eligible provider credential is added through the secure in-app flow.

Purpose: verify a real AI request through the AI Gateway after a provider key is configured.

1. Use a provider account you are eligible to hold under that provider's terms. If adult account ownership is required, ask a parent or guardian to handle it.
2. In AI Central, open the provider connection/settings area.
3. Add the provider key only through the intended secure in-app flow. Never send the key in chat or put it in GitHub.
4. Select a low-cost model and send one harmless, short test prompt.
5. Confirm a response appears and that the conversation is saved to the signed-in user's history.
6. Check that usage is attributed to the correct user and that another account cannot see the key or conversation.

**Verification:** one successful live provider response, saved to the correct account. A model list loading successfully is not proof that generation works. Remove/revoke a test key if it is no longer needed.

## What the maintainer will verify after you finish

- Guardian's next scheduled run is checked for new findings; the current live scan is clean and stale proposals have been resolved.
- Auth security advisor no longer reports leaked-password protection disabled.
- Cross-account results are reviewed only when an independent tester session becomes available.
- A real provider generation request is verified without exposing the provider key.
- Any failure is documented before making code or database changes.

## Stop conditions

Stop and report the exact dashboard message if:
- the founder account is ambiguous;
- the setting is unavailable or asks for a plan upgrade;
- the dashboard asks to rotate or replace unrelated secrets;
- a test would require sharing credentials;
- a test account appears to have owner/admin privileges unexpectedly.

No database migrations, RLS policy changes, production data deletion, or unrelated Auth changes are part of this checklist.
