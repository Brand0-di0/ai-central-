# Founder setup and closed-beta handoff

This guide contains only steps that require the founder's own account or independent browser session. It does not authorize production migrations, data changes, provider billing, or unrelated Auth setting changes.

## Before starting

- Open the AI Central app from its canonical address: https://brand0-di0.github.io/ai-central-/
- Never paste passwords, verification codes, database passwords, service-role keys, provider API keys, access tokens, or recovery codes into ChatGPT, GitHub issues, screenshots, or chat.
- Do not create or share an `AIC_OWNER_USER_ID` secret. The deployed owner functions use the locked database identity, not that secret.
- Follow the age and guardian-consent requirements of any external provider. Do not falsify age or bypass eligibility requirements.

## 1. First real sign-in and verified founder bootstrap — PENDING

The live database currently reports:

- `private.aic_founder_setup.setup_status = awaiting_verified_owner`.
- No row is currently configured in `public.aic_owner_identity`.
- The owner-only `beta-admin` v7 and `system-guardian` v18 functions reject owner operations until the canonical identity is initialized.
- One confirmed Auth account exists and previously signed in, but the project has 0 profile rows, 0 beta-access rows, and 0 configured owner-identity rows. This does not prove which person owns that account.

Steps:

1. Open the app at the canonical URL and complete the supported account creation or sign-in flow using the account intended to own AI Central.
2. Complete email verification if Supabase requests it. The app's signup code requests a redirect back to the full GitHub Pages app path; the Supabase Auth URL configuration must allow that exact path, not only the GitHub Pages domain root.
3. Confirm that the signed-in session returns to the app and that the account is recognized. A successful signup message alone does not grant closed-beta access or founder privileges.
4. Stop before trying to bypass the beta gate, grant access to yourself, or edit owner tables. The verified owner identity must be initialized through a reviewed, one-time secure bootstrap after the intended account is verified.
5. Do not send passwords, email verification codes, session tokens, or account UUIDs in chat. Report only whether the sign-in and verification flow succeeded or the exact non-secret error shown.

**Current verification:** founder bootstrap remains blocked. Do not bind an arbitrary Auth account, create an owner secret, or edit `public.aic_owner_identity` manually. The deployed owner-only admin and Guardian UI actions are not operational until this prerequisite is complete.

## 2. Check email redirect configuration if confirmation does not return to the app

The frontend uses the current page URL as `emailRedirectTo`. For GitHub Pages this should resolve to:

`https://brand0-di0.github.io/ai-central-/`

In Supabase Dashboard → Authentication → URL Configuration, inspect the Site URL and Redirect URLs. Confirm the exact app path is allowlisted. If the email instead returns to `https://brand0-di0.github.io/` and shows a 404, the domain root is not the app path. Do not change unrelated URLs or email templates without reviewing the current values first.

## 3. Leaked-password protection — PLAN LIMITATION

The Supabase security advisor reports native leaked-password protection disabled. Supabase documents this feature as available on Pro plan and above. The current app's Pwned Passwords k-anonymity check is defense-in-depth only and is not a replacement for server-side Auth protection.

- Do not change plans, payment settings, or unrelated Auth options as part of this checklist.
- Record the native feature as unavailable on the current plan, or have the project owner decide separately whether a plan change is appropriate.
- Do not treat client-side screening as full protection.

## 4. Initial single-account smoke tests — AFTER VERIFIED ACCESS

After the intended founder account has been securely bound and granted the correct access, verify:

- Sign-in, sign-out, email confirmation, beta gate, refresh, and browser Back behavior.
- Mobile navigation and theme preferences.
- Profile editing and private avatar upload.
- Community, project, server, and messaging screens.
- AI Workspace loading, honest missing-provider errors, and private saved conversation UI.
- Owner-only beta administration and Guardian reports.

Do not infer that a screen works because it is present in HTML or passes CI. Record each result in the [Closed-Beta Test Matrix](CLOSED-BETA-TEST-MATRIX.md). Cross-account privacy, friend requests, DM isolation, and server membership require a genuinely separate tester session; a SQL/service-role simulation is not a substitute.

## 5. Candidate rollout — deployed 2026-12-30

PR #16 is merged and its frontend is live on GitHub Pages. Main CI and Pages deployment passed for merge commit `625b793db1ffecc529ff8ab8eb71a4975a164e8b`.

- Server-channel attachments are live. The applied migration is recorded as `20261230171720_aic_server_message_attachments`; the attachment table has RLS enabled and anonymous SELECT is denied.
- The `aic-server-files` bucket is private and limited to 8 MB.
- `system-guardian` v18 and `aic-automation-worker` v2 are deployed.
- The video feed, attachment upload UI, Guardian alert read action, and AIC orb improvements are available on the deployed app.
- Runtime tests still need a real admitted browser session. Two-account privacy and membership tests need an independent second account.
- The live migration history and repository SQL file timestamps still differ; do not run a blind `db push` or replay missing historical migrations.

## 6. Prepare a provider connection test — NOT YET VERIFIED

## 6. Prepare a provider connection test — NOT YET VERIFIED

The provider gateway is deployed, but no saved user-provider connection or live provider generation has been verified.

1. Use only a provider account you are eligible to hold under that provider's terms. If adult account ownership or guardian consent is required, a parent or guardian must handle that connection.
2. Add a provider credential only through the secure in-app flow after account access is working. Never share a key in chat or put it in GitHub.
3. Start with one short, harmless test request.
4. Confirm the actual provider/model is identified, a real answer is returned, and the conversation is saved to the signed-in account.
5. Confirm the secret is not returned to the browser, browser storage, logs, or GitHub. Revoke a disposable test credential when it is no longer needed.

A model list loading is not proof that generation works. Consumer AI subscriptions do not automatically grant API access.

## What the maintainer will verify after the founder-side steps

- Review the verified bootstrap without exposing account credentials.
- Confirm owner-only beta-admin and Guardian routes work only for the canonical owner.
- Re-run Guardian and Supabase security-advisor checks.
- Review the first real account flow and any non-secret error evidence.
- Run independent two-account privacy tests when a second authorized session is available.
- Verify a real provider request only after an eligible provider connection is configured.
- Apply PR #16 migration, deploy its functions, and merge/deploy its frontend only after the rollout review and production approval.

## Stop conditions

Stop and report only the non-secret error or dashboard message if:

- the account intended to be the founder is ambiguous;
- the confirmation email does not arrive or returns to a 404 page;
- Supabase asks for a plan upgrade or unrelated setting changes;
- a test appears to require sharing credentials;
- an ordinary tester appears to receive owner/admin privileges unexpectedly.

No production database migration, broad RLS policy change, production data deletion, payment activation, or AIC autonomous action is authorized by this checklist.