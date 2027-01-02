# AI Central — Closed-Beta Test Matrix

**Purpose:** record observable pass/fail evidence for the deployed platform and release candidate. A successful static check is not a substitute for an authenticated browser test. Never record passwords, tokens, API keys, private message bodies, or personal data in this file or GitHub issues.

## Test environment and verified baseline

- Verified application baseline: [55a4035e7cdf0faaae3d21c4ac24797e7ff32a15](https://github.com/Brand0-di0/ai-central-/commit/55a4035e7cdf0faaae3d21c4ac24797e7ff32a15); the evidence below records this code commit, while later commits in this snapshot are documentation-only.
- [AIC frontend checks](https://github.com/Brand0-di0/ai-central-/actions/runs/53092755614) and [GitHub Pages deployment](https://github.com/Brand0-di0/ai-central-/actions/runs/53092754791) both completed successfully for this exact commit on 2027-01-01 05:10 UTC. The public Pages URL could not be independently opened by the available web probe; workflow success is not represented as a browser smoke test.
- All six deployed Edge Functions are ACTIVE: aic-core v4, ai-gateway v7, ai-chat v6, aic-automation-worker v2, system-guardian v18, and beta-admin v7.
- Live database inspection: 46 public tables, RLS enabled on all 46; 52 migration records versus 44 versioned repository SQL files. Do not run blind migration replay or db push.
- Current counts: 1 Auth account, 1 profile, 1 active beta grant, 0 saved provider connections, and 1 public owner-identity row. The private founder setup record remains `awaiting_verified_owner`, with no owner binding or configured timestamp. The public owner row and private bootstrap record remain inconsistent; founder bootstrap is NOT VERIFIED.
- The latest Guardian result recorded in the existing evidence remains the 2027-01-01 05:00 UTC run: 0 critical findings, 0 warnings, 40 required tables and 26 RLS tables checked. No newer Guardian result was independently established in this run.
- Supabase security issues check completed and still reports native leaked-password protection disabled (warning; current plan limitation documented in the founder checklist).
- Independent two-account privacy tests and one real authorized provider-backed AI request remain outstanding. Do not mark the beta ready based on CI or deployment alone.

Historical baseline notes below are retained for audit context; the current evidence above supersedes older counts and statuses.

- App: https://brand0-di0.github.io/ai-central-/
- Repository: https://github.com/Brand0-di0/ai-central-
- Production branch: `main`, deployed merge commit `625b793db1ffecc529ff8ab8eb71a4975a164e8b` (2026-12-30).
- PR [#16](https://github.com/Brand0-di0/ai-central-/pull/16) is merged. GitHub Actions passed: main frontend checks run 422 and Pages deployment run 251.
- Live Supabase project: AI Central, region `eu-west-1`.
- Live Edge Functions: `aic-core` v4, `ai-gateway` v7, `ai-chat` v6, `aic-automation-worker` v2, `system-guardian` v18, `beta-admin` v7.
- PR #16 changes are **live on main and deployed**: short-video feed, private server-channel attachments, Guardian alert mark-read, worker claim hardening, and the repaired AIC orb. The migration is recorded live as `20261230171720_aic_server_message_attachments`.
- Live schema inspection found 46 public tables and RLS enabled on all 46. The new server-attachment table is among them. The friendship daily-activity ledger has no direct anon/authenticated table privileges; its trigger-owned function remains able to update it. This is schema evidence only; it does not prove cross-user policies work correctly.
- Latest live Guardian run before v18 deployment: **2026-12-30 17:00:00 UTC**, status `warning`, 39 required tables checked, 26 RLS tables checked, 0 critical findings, 1 warning. The warning is the unconfigured founder identity. The next scheduled run after v18 will also monitor the newly added server-attachment table/bucket. Separately, the Supabase security advisor reports Auth leaked-password protection as disabled.
- Live founder setup state is still `awaiting_verified_owner`, with no owner binding/configured timestamp in the private setup record. Separately, one public owner-identity row currently matches the only confirmed Auth account; one profile and one active beta grant exist. These records are inconsistent, so secure founder bootstrap and owner-only runtime authorization remain unverified.
- Independent tester accounts A and B are not yet available. Do not use service-role SQL or impersonation as evidence of client-side isolation.

Record app version/commit, date, browser/device, test role, expected result, actual result, and pass/fail. Redact identifiers in public reports.

## Gate 0 — release preconditions

| ID | Check | Expected result | Current status |
|---|---|---|---|
| G0.1 | Verified founder bootstrap | Intended owner signs in; approved secure flow binds the locked owner identity; client roles cannot read or change it | **BLOCKED** — private setup record is still `awaiting_verified_owner` with no binding/configured timestamp; a separate public owner row exists but does not prove the reviewed bootstrap completed |
| G0.2 | Owner-only Edge Functions | `beta-admin` and `system-guardian` recognize only the canonical owner identity | **NOT VERIFIED** — active versions v7/v18 and a public owner row exist, but authenticated owner-session and non-owner denial tests are outstanding |
| G0.3 | Auth leaked-password protection | Native Supabase leaked-password checking enabled, or plan limitation formally accepted with compensating controls | **WARNING** — disabled; current Supabase plan does not expose native feature |
| G0.4 | Founder-only admin UI | Verified founder can open admin; ordinary admitted users cannot invoke owner actions | **NOT TESTED** — requires G0.1 and a real founder session |
| G0.5 | Beta access grants | Owner and selected testers have intended active grants; no accidental admin grant | **PARTIAL** — one active grant exists for the only account; owner-session validation and tester grant review remain outstanding |
| G0.6 | Guardian scheduled scan | Latest run and monitored scope are accurate; critical findings resolved | **PARTIAL** — 17:00 UTC run checked 39 required tables / 26 RLS tables; 0 critical, 1 founder-identity warning. v18 is deployed; next scheduled scan will check the extra attachment table/bucket. |
| G0.7 | Candidate rollout readiness | PR checks pass; database migration, Edge Functions, and frontend match the deployed release | **PASS** — PR #16 merged; migration applied; Guardian v18, worker v2, frontend checks run 422 and Pages run 251 succeeded |
| G0.8 | Migration source-of-truth parity | Applied migration history and versioned SQL source files are reconciled before future schema changes | **BLOCKED for future migrations** — 52 live records vs 44 versioned files; 9 source names missing, 9 version mismatches, 1 orphaned legacy file. The additive attachment migration itself is already applied. |

## Gate 1 — first account, authentication, and beta gate

Run only after the intended owner has confirmed the correct account. Do not share passwords or verification codes.

| ID | Action | Expected result | Current status |
|---|---|---|---|
| A1.1 | Open app signed out | Closed-beta sign-in/landing view; no protected data exposed | NOT TESTED in live browser |
| A1.2 | Complete the first real sign-in/account flow | Email confirmation and redirect behave as configured; no 404 or dead-end; session is recognized | **PARTIAL** — email-confirmed account, previous successful sign-in, profile, and active beta grant are present; full live browser redirect/back-flow test is still not recorded |
| A1.3 | Sign in as an admitted tester | App loads only after server-backed beta access check | NOT TESTED |
| A1.4 | Sign in as an account without active beta access | Protected app remains inaccessible | NOT TESTED |
| A1.5 | Sign out, then use browser Back | Protected data is not revealed from a stale authenticated view | NOT TESTED |
| A1.6 | Revoke/expire a test beta grant through owner flow | Next protected request is denied; client-side state cannot bypass the server | BLOCKED until owner bootstrap |
| A1.7 | Confirm invalid/expired email link behavior | Clear error and safe retry path; no broken GitHub Pages path | NOT TESTED |

## Gate 2 — profile and privacy

| ID | Action | Expected result | Current status |
|---|---|---|---|
| P2.1 | A edits own profile | Allowed and persisted | NOT TESTED |
| P2.2 | A attempts to edit B's profile | Denied server-side | BLOCKED — needs two accounts |
| P2.3 | A changes profile visibility | Visibility respected by B and signed-out visitor | BLOCKED — needs two accounts |
| P2.4 | A enables private/ghost mode | Unauthorized account cannot view private profile details | BLOCKED — needs two accounts |
| P2.5 | Upload/change avatar | Stored in private bucket; authorized owner can retrieve it | NOT TESTED |
| P2.6 | B attempts to retrieve A's private avatar object | Denied | BLOCKED — needs two accounts |

## Gate 3 — friends and direct messages

| ID | Action | Expected result | Current status |
|---|---|---|---|
| D3.1 | A sends B a friend request | Request appears for B | BLOCKED — needs two accounts |
| D3.2 | B accepts/declines request | State is consistent for both accounts | BLOCKED — needs two accounts |
| D3.3 | A and B exchange DMs | Only participants can read the conversation | BLOCKED — needs two accounts |
| D3.4 | A opens a non-friend/non-participant conversation | Denied | BLOCKED — needs two accounts |
| D3.5 | Upload a DM attachment | Private object and message association created for intended conversation | BLOCKED — needs two accounts |
| D3.6 | Unrelated account opens a copied attachment URL | Access denied | BLOCKED — needs two accounts |
| D3.7 | Remove/revoke friendship | Messaging access follows the documented product rule; history remains private | BLOCKED — needs two accounts |
| D3.8 | Check mutual friendship streak after daily activity | Both sides show the same streak and record only eligible activity | BLOCKED — needs two accounts |

## Gate 4 — servers, channels, realtime, and file attachments

| ID | Action | Expected result | Current status |
|---|---|---|---|
| S4.1 | A creates a test server | A is owner/member as designed | NOT TESTED |
| S4.2 | B joins a public beta server using the supported flow | Membership appears and is scoped to that server | BLOCKED — needs two accounts |
| S4.3 | A sends a channel message while B is connected | B receives the message through realtime and refresh | BLOCKED — needs two accounts |
| S4.4 | C (non-member) attempts to read a channel | Denied by database policy | BLOCKED — needs two accounts |
| S4.5 | A removes B from a server | B loses access to protected channel data | BLOCKED — needs two accounts |
| S4.6 | Member attempts to post in a read-only announcement channel | Ordinary members cannot post; authorized managers can publish | NOT TESTED |
| S4.7 | Upload an allowed image/PDF/plain-text file | File is private, limited to 8 MB, and readable only by server members | **NOT TESTED** — migration, private bucket and member-scoped policies are live; requires an authenticated server-member session |
| S4.8 | Attempt unsupported MIME type or file larger than 8 MB | Rejected by client and server; no public object created | **NOT TESTED** — database and bucket limits are live; runtime rejection test pending |
| S4.9 | Non-member attempts to access a server attachment | Denied, including with a copied object path | **BLOCKED** — two independent accounts required |
| S4.10 | Attempt attachment in read-only announcement channel as a normal member | Rejected server-side | **NOT TESTED** — database policy is deployed; runtime membership/manager test pending |

## Gate 5 — community and short-video feed

| ID | Action | Expected result | Current status |
|---|---|---|---|
| C5.1 | Publish a community text/image/video post | Post and media metadata persist; media remains in private storage with signed access | NOT TESTED in live browser |
| C5.2 | Open short-video feed and refresh | Only video posts appear; empty/loading/error states are clear | **NOT TESTED** — frontend is live on main; requires an admitted browser session |
| C5.3 | Like, comment, and repost a video | Counts and actions persist and update without duplicate actions | **NOT TESTED** — feature is live; authenticated runtime test pending |
| C5.4 | Open a post's media URL as an unrelated user | Access follows the community-media privacy rules | BLOCKED — needs two accounts |

## Gate 6 — AI Workspace and provider gateway

| ID | Action | Expected result | Current status |
|---|---|---|---|
| AI6.1 | Connect an eligible provider through the secure flow | Credential stored server-side; raw key never returned to browser or logs | NOT TESTED |
| AI6.2 | Request a short response from one selected model | Real provider response returned with correct provider/model identity | **BLOCKED** — no provider request proven |
| AI6.3 | Reload conversation | Signed-in user sees their own saved history | NOT TESTED |
| AI6.4 | B attempts to read A's conversation | Denied | BLOCKED — needs two accounts |
| AI6.5 | Submit without provider credentials | Clear missing-credential error; no fake success | NOT TESTED |
| AI6.6 | Use an invalid disposable test credential | Clear failure; secret is not echoed | NOT TESTED |
| AI6.7 | Repeat requests within quota | Server-side rolling-hour limit is enforced | NOT TESTED |
| AI6.8 | Inspect browser storage/network | No provider secret or service-role key exposed | NOT TESTED |

Provider account eligibility, billing, and guardian-consent requirements must be followed. Do not assume a consumer AI subscription automatically provides API access.

## Gate 7 — owner administration, Guardian, and automation

| ID | Action | Expected result | Current status |
|---|---|---|---|
| O7.1 | Verified founder opens beta admin | Owner identity verified server-side | **BLOCKED** — owner bootstrap incomplete |
| O7.2 | Tester A attempts an owner action | Rejected server-side | BLOCKED until owner/test account runtime tests |
| O7.3 | Founder grants a short beta entitlement to B | Grant recorded with intended expiry and audit | BLOCKED until owner bootstrap |
| O7.4 | Founder revokes B's access | B loses protected access | BLOCKED until owner bootstrap |
| O7.5 | Guardian scheduled scan runs | Completes and checks expected tables | PARTIAL — scheduled runs observed; latest run has one warning |
| O7.6 | Repeat an identical Guardian finding | Pending proposal is deduplicated | PARTIAL — last run recorded one deduplicated proposal |
| O7.7 | Guardian proposes a repair | Proposal only; no production repair without explicit owner approval | PARTIAL — verify in owner UI after bootstrap |
| O7.8 | Mark Guardian alerts as read | Only verified owner alerts are marked; audit record is created | **BLOCKED** — Guardian v18 feature is deployed; owner bootstrap remains incomplete |
| O7.9 | Run two overlapping scheduled-worker invocations | Same due automation is not processed twice | **NOT TESTED** — worker v2 with compare-and-swap claim is deployed; concurrent invocation test pending |
| O7.10 | Verify Guardian external notification delivery | Clearly state email/push/SMS are not implemented unless separately added and tested | NOT IMPLEMENTED |

## Gate 8 — data, UI, mobile, and monetization safeguards

| ID | Action | Expected result | Current status |
|---|---|---|---|
| M8.1 | Open app on a narrow Android viewport | Navigation and primary actions remain usable | NOT TESTED |
| M8.2 | Switch themes and reload | Appearance preference persists for that user | NOT TESTED |
| M8.3 | Open community, DMs, servers, and AI Workspace | No broken navigation or blank page | NOT TESTED |
| M8.4 | Open incomplete Design Studio or import/export paths | Clearly marked unavailable; no false success | PARTIAL — remaining gaps documented |
| M8.5 | Review a marketplace listing | Listing is not represented as completed checkout/payment | NOT TESTED |
| M8.6 | Inspect browser storage/network | No service-role/provider secrets or unauthorized data exposure | NOT TESTED |
| M8.7 | Verify sales and payment gates | Checkout, recurring billing, refunds, and payouts remain disabled | Schema/docs indicate disabled; re-check before beta |

## Post-rollout verification order

1. **Rollout complete:** PR #16 is merged, the attachment migration is applied, Guardian v18 and worker v2 are deployed, and main CI / Pages deployment have passed.
2. Complete verified founder bootstrap through the intended secure setup flow. Do not bind an arbitrary Auth user or manually edit the locked identity table.
3. Run single-account browser tests for the video feed, server file upload, Guardian UI, AIC orb and mobile navigation.
4. Run independent two-account tests for profile privacy, friendships, DMs, server membership and attachment isolation. Do not simulate these with service-role SQL.
5. Verify one real provider-backed AI response through an eligible secure credential flow; do not share API keys in chat.
6. Reconcile migration source history before any future schema changes; do not run a blind `db push` or replay missing historical migrations.
7. Re-run Supabase issues/Guardian checks and document each result before inviting a wider beta cohort.

## Result recording template

- Test ID:
- Date/time (UTC):
- App commit / deployed function version:
- Browser/device:
- Account role (founder / tester A / tester B):
- Expected:
- Actual:
- Result (PASS / FAIL / BLOCKED):
- Safe evidence (redacted screenshot or error text):
- Follow-up issue:

## Release decision

Do **not** describe AI-Central as ready for wider beta until:
1. Verified founder bootstrap and first founder sign-in pass.
2. Leaked-password protection plan limitation is accepted or the native protection is enabled.
3. Independent two-account privacy and messaging tests pass.
4. One real provider generation succeeds without exposing credentials.
5. No unresolved critical security finding remains.
6. PR #16's migration, Edge Function updates, and frontend are deployed; runtime tests for the new attachment and video flows are still required.
7. Every failed/blocking test is fixed or explicitly accepted with documented mitigation.

This matrix does not authorize production migrations, broad RLS policies, deletion of production data, payment activation, or AIC autonomous actions. A second account is required for cross-account isolation evidence; such evidence must never be simulated with service-role privileges.