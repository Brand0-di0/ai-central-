# AIC Closed-Beta Admin Operations

**Status:** source code exists at `supabase/functions/beta-admin/index.ts` on `aic-foundation`. It is not deployed. It requires the beta tables from `docs/closed-beta-rollout.md`; do not invoke it until those tables and RLS policies have been reviewed and installed in a development database.

## What the function can do

The function accepts only authenticated requests from the AIC GitHub Pages origin and only the single owner account configured server-side.

## Single-owner root authority

AIC has exactly one root owner: the Auth user whose UUID is stored in the server-side `AIC_OWNER_USER_ID` secret. This identity is not assigned by a browser field, profile name, email display value, client-side role, or database row writable by a tester.

- Only that authenticated account can call owner actions. All other accounts are rejected by the Edge Function before any privileged operation.
- There are no co-owners, moderators with root privileges, delegated superadmins, or AI-agent superadmin identities.
- The root owner's beta access is permanent and does not depend on a tester grant or expiry date. The frontend only enables this bypass after the Edge Function verifies the signed-in account.
- Owner-targeted grant/revoke actions are rejected, preventing accidental removal of the root owner's authority.
- AI features and automation must never receive the service-role key or the root owner's identity token. They may prepare proposals, but cannot silently exercise root privileges.
- The owner can grant or revoke ordinary tester access and temporary Pro trials. Additional owner powers must be implemented as explicit server-verified actions, not as client-only buttons.

**Important:** “Root owner” means sole application administrator, not immunity from the hosting provider, Supabase organization owner controls, account recovery rules, or applicable law. Keep account recovery and MFA under the owner's control; do not share the owner login or service-role secret.


Supported actions:

- `grant_access`: grant an existing Auth user beta access for 1–90 days.
- `grant_pro`: grant an existing Auth user a Pro trial for 1–30 days.
- `revoke_access`: revoke an existing user's beta access.
- `revoke_pro`: revoke active Pro entitlements for an existing user.

It does not invite users, create Auth accounts, or grant access to anonymous visitors. The owner first invites a selected tester through Supabase Auth, then uses the tester's Auth user UUID for the grant operation. The branch frontend includes an owner-only Beta Management page; it appears only after the Edge Function confirms the signed-in user against `AIC_OWNER_USER_ID`.

## Server secrets

Supabase Edge Functions provide `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in the function runtime. Confirm these are available in the project secrets before deployment.

Set one additional secret:

- `AIC_OWNER_USER_ID`: the UUID of the AIC owner account from Supabase Auth.

Never place the service-role key or any of these secrets in `index.html`, browser storage, GitHub source, screenshots, or chat messages. The function fails closed if the owner UUID is missing or invalid.

## Example request from an authenticated AIC client

The call must be made only from an owner-only admin interface after the owner signs in. The function independently verifies the JWT and compares the authenticated user ID with `AIC_OWNER_USER_ID`; hiding the UI button is not the security boundary.

```js
const { data, error } = await supabase.functions.invoke("beta-admin", {
  body: {
    action: "grant_access",
    user_id: "EXISTING_AUTH_USER_UUID",
    days: 14
  }
});
if (error) throw error;
```

Use `grant_pro` with a `days` value from 1 to 30 to issue a Pro trial. The example UUID above is a placeholder, not a real user.

## Deployment checklist

1. Create a Supabase development branch only after reviewing its quoted cost.
2. Create and apply the beta schema through the official Supabase migration workflow in that isolated branch.
3. Test all four actions with a non-owner JWT and confirm each is rejected.
4. Test the four actions with the owner JWT against a test Auth user.
5. Verify expired and revoked beta access is rejected by RLS and the frontend.
6. Configure `AIC_OWNER_USER_ID` as an Edge Function secret.
7. Deploy with JWT verification enabled.
8. Only then add an owner-only admin panel to the AIC UI.

The current production database has no `beta_access` or `beta_entitlements` tables, and the production function is not deployed. This source file alone does not grant anyone access.


## Dedicated founder account and name-change policy

- Create the separate founder Auth account manually in Supabase Auth; the app/assistant never creates, guesses, or stores its password.
- Set the server-side Edge Function secret `AIC_OWNER_USER_ID` to that account's Auth UUID. The first successful `check_owner` request bootstraps the protected `aic_owner_identity` row.
- The founder profile is always hidden from ordinary profile searches and profile/post reads. Only the founder and Auth users explicitly added through the owner-only allowlist can view it.
- The founder's own profile and posts remain available to the founder. The founder's verified identity is exempt from beta expiry and profile-name cooldowns.
- Regular accounts can change their username once every 7 days. They can change their display name at most twice in any rolling 3-day window. PostgreSQL triggers enforce these rules; browser-side checks are not trusted.
- The founder allowlist accepts an existing AIC Auth account email. It does not create accounts or send invitations.


## Live beta activation checklist

1. Create the dedicated founder user yourself in Supabase Dashboard → Authentication → Users. Choose the email and password there; do not send the password in chat.
2. Copy that user's Auth UUID.
3. In Supabase Dashboard → Edge Functions → Secrets, add `AIC_OWNER_USER_ID` with the Auth UUID as its value. Never put this UUID or any service-role key into the frontend.
4. Sign in to AIC with the founder account. The authenticated `check_owner` action initializes the single founder identity once. The database prevents later identity replacement or deletion.
5. Add invited testers through the owner-only Beta Management panel by granting their existing Auth UUID beta access. Add private-profile viewers from the founder privacy controls by their AIC account email.
6. Normal users: username once per rolling 7 days; display name at most twice per rolling 3 days. Database trigger checks are serialized to prevent concurrent requests bypassing the limits.

The current beta is a functional foundation for sign-in, profiles, community posts, project listings, beta feedback, founder controls and theming. AI provider runtime, direct messages, servers/channels, uploads and marketplace checkout/payouts are not yet implemented; these areas remain clearly marked as unavailable rather than simulated.


### Tester self-registration

- Testers may create their own AIC Auth account from the beta entry screen with an email and password.
- Account creation does not grant beta access. The account remains behind the beta gate until the founder approves it.
- The founder can grant or revoke beta access using either the tester's email address or Auth UUID in the Beta Management panel.
- Email confirmation follows the Supabase Auth project's configured email-confirmation setting.
