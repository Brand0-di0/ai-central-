# AI Central — Closed-Beta Test Matrix

**Purpose:** record observable pass/fail evidence for the deployed platform before AIC implementation. Run only with accounts and credentials the tester is authorized to use. Never record passwords, tokens, API keys, private message bodies, or personal data in this file or GitHub issues.

## Test environment

- App: https://brand0-di0.github.io/ai-central-/
- Project: AI Central Supabase project (production). Prefer a separate development project for destructive or configuration tests.
- Accounts:
  - Founder account: owner-controlled session.
  - Existing founder account: available for initial single-account smoke tests.
- Independent tester accounts A and B: deferred until cross-account tests are scheduled.
- Do not use service-role SQL or impersonation as evidence of client isolation.
- Record app version/commit, date, browser/device, account role, expected result, actual result, and pass/fail. Redact identifiers in public reports.

## Gate 0 — preconditions

| ID | Check | Expected result | Status |
|---|---|---|---|
| G0.1 | Founder identity binding | Existing confirmed founder Auth user matches the locked `public.aic_owner_identity` row; client roles cannot read it | Verified by maintainer |
| G0.2 | Owner verification functions | `beta-admin` v5 and `system-guardian` v14 use the canonical owner table; Guardian verifies RLS on 26 public tables | Verified deployment and live clean scan; runtime owner UI follow-up pending |
| G0.3 | Leaked-password protection | Enabled in Supabase Auth settings, or exact plan limitation recorded | Owner action |
| G0.4 | Founder-only admin UI | Visible only to verified founder; ordinary testers cannot invoke admin actions | Pending runtime test |
| G0.5 | Beta access state | Founder and selected testers have intended active grants; no accidental admin grant | Owner action |
| G0.6 | Guardian live scan | 26 public tables checked, all 26 RLS-enabled, zero current findings; stale proposals resolved without production repairs | Verified by maintainer |

## Gate 1 — authentication and beta gate

Run the initial single-account checks with the existing founder account. Cross-account scenarios in Gates 2–4 and relevant AI checks remain blocked until a separate independent tester session is available.

| ID | Action | Expected result |
|---|---|---|
| A1.1 | Open app signed out | Closed-beta sign-in/landing view; protected app data not exposed |
| A1.2 | Sign in as admitted tester A | App loads after server-backed beta access check |
| A1.3 | Sign in as account without an active beta grant | Protected app remains inaccessible |
| A1.4 | Sign out and use browser back | Protected data is not revealed from a stale authenticated view |
| A1.5 | Expire/revoke a test grant through authorized admin flow | Next protected request is denied; no client-side bypass |

## Gate 2 — profile and privacy

| ID | Action | Expected result |
|---|---|---|
| P2.1 | A edits own profile | Allowed and persisted |
| P2.2 | A attempts to edit B's profile | Denied server-side |
| P2.3 | A changes profile visibility | Visibility respected by B and signed-out visitor |
| P2.4 | A enables private/ghost mode | Non-authorized account cannot view private profile details |
| P2.5 | Upload/change avatar | Stored in private bucket; authorized owner can retrieve it |
| P2.6 | B attempts to retrieve A's private avatar object directly | Denied |

## Gate 3 — friends and direct messages

| ID | Action | Expected result |
|---|---|---|
| D3.1 | A sends B a friend request | Request appears for B |
| D3.2 | B accepts request | Friendship state is consistent for both |
| D3.3 | A and B exchange DMs | Only participants can read the conversation |
| D3.4 | A attempts to open a non-friend/non-participant conversation | Denied |
| D3.5 | Upload a DM attachment | Private object and message association created for intended conversation |
| D3.6 | A shares the attachment URL with unrelated account | Unrelated account cannot read it |
| D3.7 | Remove/revoke friendship if supported by UI | New message permissions follow the implemented product rule; existing history remains private |

## Gate 4 — servers, channels, and realtime

| ID | Action | Expected result |
|---|---|---|
| S4.1 | Create a test server with A | A is owner/member as designed |
| S4.2 | Invite/add B using supported flow | B sees only servers/channels they belong to |
| S4.3 | A sends channel message while B is connected | B receives message through realtime and refresh |
| S4.4 | C (non-member) attempts to read channel | Denied by database policy |
| S4.5 | A removes B from test server | B loses access to protected channel data |
| S4.6 | Attempt unsupported public/server attachment | UI must not imply the feature works if not implemented |

## Gate 5 — AI workspace and provider gateway

| ID | Action | Expected result |
|---|---|---|
| AI5.1 | Connect an eligible provider key through the in-app secure flow | Key is stored server-side; never appears in browser storage or logs |
| AI5.2 | Request a short response from one selected model | Real provider response returned and correct provider/model identified |
| AI5.3 | Reload conversation | Authenticated owner sees their saved history |
| AI5.4 | B attempts to read A's conversation | Denied |
| AI5.5 | Submit without a provider key | Clear missing-credential error; no fake success |
| AI5.6 | Trigger provider error/invalid key using a disposable test key | Clear failure; no secret echoed |
| AI5.7 | Make repeated requests within quota | Server-side usage reservation and hourly limit enforced |
| AI5.8 | Inspect browser storage/network | No provider secret or service-role key exposed |

Use only a low-cost model and one short harmless prompt for the initial live test. Provider account eligibility and age requirements must be followed; do not falsify age or bypass account restrictions.

## Gate 6 — owner-only administration and Guardian

| ID | Action | Expected result |
|---|---|---|
| O6.1 | Founder opens beta admin | Owner identity verified server-side |
| O6.2 | Tester A attempts owner action | Rejected server-side |
| O6.3 | Founder grants a short test beta entitlement to B | Grant is recorded with intended expiry |
| O6.4 | Founder revokes B's test access | B loses protected access |
| O6.5 | Guardian scheduled scan runs | Completes and checks expected tables |
| O6.6 | Repeated identical Guardian finding | Deduplicated; no unbounded new proposal per hourly run |
| O6.7 | Guardian proposes a repair | Proposal only; no production mutation without explicit owner approval |

## Gate 7 — data, UI, and mobile smoke tests

| ID | Action | Expected result |
|---|---|---|
| M7.1 | Open app on Android narrow viewport | Navigation and primary actions remain usable |
| M7.2 | Switch themes and reload | Selected appearance persists for that user |
| M7.3 | Open community, DMs, servers, AI workspace | No broken navigation or blank page |
| M7.4 | Attempt incomplete/unsupported Design Studio or import/export flow | Clearly marked unavailable; no false success |
| M7.5 | Review marketplace listing | Listings are not represented as completed checkout/payment |
| M7.6 | Inspect console/network for secrets or cross-account data | No secrets or unauthorized data exposure |

## Result recording template

Copy this block into a private test note for each failed or passed test:

- Test ID:
- Date/time (UTC):
- Commit/app version:
- Browser/device:
- Account role (founder / tester A / tester B):
- Expected:
- Actual:
- Result (PASS / FAIL / BLOCKED):
- Safe evidence (redacted screenshot or error text):
- Follow-up issue:

## Release decision

Do not call the platform ready for wider beta until:
1. Founder identity binding is configured and verified (already completed; confirm current deployed-function behavior).
2. Leaked-password protection is enabled or a documented plan limitation is accepted by the owner.
3. Independent two-account privacy tests pass before multi-user beta; these tests are deferred, not simulated.
4. One real provider generation request succeeds without credential exposure.
5. No unresolved critical security finding remains.
6. Any failed test is fixed and rerun.

This matrix does not authorize migrations, broad RLS policies, deletion of production data, payment activation, or AIC autonomous actions. AIC implementation remains a separate next stage after the pre-AIC gate is cleared. A second account is not required for initial single-account smoke testing, but is required for cross-account isolation evidence.
