# Founder setup and closed-beta handoff

This guide contains only steps that require the founder's own Supabase account, provider account, or independent browser session. It does not authorize production changes beyond the specific settings described.

## Before starting

- Open the AI Central Supabase project in the dashboard.
- Do not paste database passwords, service-role keys, provider API keys, access tokens, or recovery codes into ChatGPT, GitHub issues, screenshots, or chat.
- Use a password manager for secrets.
- If a provider's terms require an adult account holder, have a parent or guardian handle that provider account. Do not falsify age or bypass eligibility rules.

## 1. Confirm the founder Auth user

Purpose: set the Guardian owner identity to the correct Supabase Auth account. The owner UUID must never be guessed.

1. In Supabase Dashboard, open the AI Central project.
2. Open **Authentication → Users**.
3. Find the account that should own AI Central.
4. Open its details and copy the **User UID** (UUID) locally. Do not send it in chat or publish it.
5. Confirm that this is the intended founder account, not a test or secondary account.
6. Keep the UUID ready for the next step.

**Verification:** the UUID belongs to the intended founder login and is visible in the Auth user details.

## 2. Set the Guardian owner secret

Purpose: let System Guardian recognize the founder identity. This is a server-side Edge Function secret, not a frontend variable.

1. In Supabase Dashboard, open **Edge Functions → Secrets** (the menu wording may vary).
2. Add or update the secret named exactly `AIC_OWNER_USER_ID`.
3. Set its value to the founder **User UID** from step 1.
4. Save the secret. Do not add it to GitHub, source code, app settings, or a `VITE_*` variable.
5. Do not change other secrets.

**Verification:** the secret exists under the exact name `AIC_OWNER_USER_ID`. The value must match the intended founder Auth UID exactly. After this is saved, the technical maintainer can run a read-only Guardian verification; no UUID needs to be shared in chat.

## 3. Enable leaked-password protection

Purpose: improve password security for Supabase Auth.

1. In the project dashboard, open **Authentication** and locate the password/security protection settings.
2. Find **Leaked password protection** (the exact section name can vary by dashboard version).
3. Enable it and save.
4. Do not change minimum password length, password requirements, email confirmation, redirect URLs, or other Auth settings as part of this task.

**Verification:** return to the setting and confirm leaked-password protection is enabled. If the setting is unavailable on the current plan, stop and report the exact message; do not change plans or enable unrelated options.

## 4. Prepare an independent second test account

Purpose: verify real client-side isolation, friend requests, DMs, server membership, and beta access.

1. Use a second email address you control and are allowed to use, or ask a trusted tester to create their own account.
2. Register through the AI Central beta flow. Do not share passwords.
3. Keep the founder and second accounts in separate browser sessions (for example, normal browser and private/incognito window). Do not sign both into the same session.
4. Confirm both accounts can sign in and reach only the pages allowed by their beta access.
5. Do not grant admin/owner privileges to the second account.

**Tests to run after both accounts exist:**
- Send and accept a friend request in both directions.
- Confirm a non-friend cannot open private DM content.
- Confirm each account can see only its own private profile data and private files.
- Confirm a server/channel is visible only to members with the intended access.
- Confirm beta access can be granted/revoked by the authorized owner flow only.
- Record pass/fail and the exact visible error; never include passwords, tokens, or private message contents.

**Verification:** two genuinely separate user sessions exist. Service-role or SQL impersonation is not a substitute for this client isolation test.

## 5. Prepare a provider connection test

Purpose: verify a real AI request through the AI Gateway after a provider key is configured.

1. Use a provider account you are eligible to hold under that provider's terms. If adult account ownership is required, ask a parent or guardian to handle it.
2. In AI Central, open the provider connection/settings area.
3. Add the provider key only through the intended secure in-app flow. Never send the key in chat or put it in GitHub.
4. Select a low-cost model and send one harmless, short test prompt.
5. Confirm a response appears and that the conversation is saved to the signed-in user's history.
6. Check that usage is attributed to the correct user and that another account cannot see the key or conversation.

**Verification:** one successful live provider response, saved to the correct account. A model list loading successfully is not proof that generation works. Remove/revoke a test key if it is no longer needed.

## What the maintainer will verify after you finish

- Guardian recognizes the founder identity and no longer reports the missing-owner warning.
- Auth security advisor no longer reports leaked-password protection disabled.
- Two-account results are reviewed against the actual RLS and application flows.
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
