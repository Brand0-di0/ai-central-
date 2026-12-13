# AIC Privacy and User Data Sovereignty — Product & Security Requirements

## Core promise

User data belongs to the user. AIC must not disclose, publish, sell, expose, or make a user's private information available to another person, workspace, agent, provider, or integration unless the user has clearly authorized that specific disclosure. Privacy is the default, not an optional premium feature.

## Default-deny privacy model
- New profiles, conversations, files, projects, artifacts, agent runs, and workflows are private by default.
- No public directory, search index, community feed, or project page may reveal private content.
- No workspace member, collaborator, AI agent, or integration receives access merely because it exists in the same app.
- Access is granted only to the minimum data and actions required for a stated purpose.
- AIC must not use private user content for public examples, training, analytics exports, or promotional material without a separate, explicit opt-in.

## Granular sharing controls
Users must be able to choose:
- Exactly which item or fields to share (not an entire account or conversation by default).
- The recipient: a named person, a specific workspace, a selected AI agent, or a named external provider.
- The permitted actions: view, comment, edit, download, or execute.
- The duration: one-time, time-limited, or until revoked.
- Whether recipients may reshare or export, where technically enforceable.

Before sharing or sending data externally, show a clear preview of the exact content, recipient, purpose, and access duration. Never bundle hidden files, conversation history, credentials, or unrelated metadata into a share.

## AI and provider boundaries
- Each agent receives only the task-specific prompt, context, and artifact references explicitly authorized for that run.
- Agents cannot browse a user's entire account, private history, or unrelated projects by default.
- When a request is routed to an external AI provider, show which provider receives the content and what data is sent before first use or whenever the destination/data scope materially changes.
- Clearly explain that once data is sent to a third-party provider, that provider's own retention, processing, and privacy terms also apply; AIC cannot promise to control the provider's independent systems.
- Offer local/private processing only where it is genuinely available and clearly label its limitations.
- Never send credentials, access tokens, private keys, or unrelated personal data to a model as context.

## Consent and revocation
- Consent must be specific, informed, affirmative, and recorded; pre-ticked boxes and vague blanket consent are not acceptable.
- Users can review active shares, connected apps, agent permissions, and provider connections in one permissions center.
- Revoking access blocks future access immediately where possible. Explain that revocation cannot recall copies already downloaded, messages already delivered, or data already processed by an external provider.
- Publishing a project requires a separate preview and confirmation of every included item.
- Public project templates must be scrubbed of secrets, personal data, private chat logs, and hidden metadata before publication.

## Security controls
- Enforce authorization on the server for every read/write operation; never rely only on hidden frontend controls.
- Use Supabase RLS for user-facing records and verify workspace/project membership and role on every request.
- Keep service-role keys, provider secrets, signing keys, and encryption keys server-side in managed secret storage; never put them in frontend bundles, localStorage, public repositories, prompts, or logs.
- Encrypt data in transit and at rest; use managed key handling and rotation for sensitive secrets.
- Use short-lived, scoped access tokens and least-privilege service identities.
- Keep audit records for access grants, sharing, exports, publishing, permission changes, and administrative access. Avoid logging raw private content or credentials.
- Provide secure account recovery and session/device management.
- Protect against insecure direct object references, cross-tenant access, overbroad storage policies, and accidental public buckets.

## User controls and transparency
A Privacy Center should show:
- What data AIC stores and why.
- Active shares, connected services, and agent permissions.
- Which providers received content and when, where this can be reliably recorded.
- Download/export and deletion controls.
- Retention settings and the status of deletion requests.
- Security and access history in understandable language.

Deletion must be honest and verifiable: explain retention exceptions, backups, and third-party copies that AIC cannot directly erase. Do not claim that data is fully erased from an external provider unless that has been confirmed.

## Non-negotiable rules
1. Private by default; deny access unless explicitly granted.
2. No sale or disclosure of personal data.
3. No silent sharing with AI providers or integrations.
4. No AI agent may expand its own access or share data onward.
5. No public publishing without an exact-content preview and user confirmation.
6. Revocation, export, and deletion controls must be accessible.
7. AIC must never promise absolute secrecy or total control over third-party providers; explain the boundary clearly.

## Acceptance tests before launch
- User A cannot read User B's private profile fields, chats, files, artifacts, or project data by changing an ID or URL.
- A collaborator sees only explicitly shared project items and allowed actions.
- An agent cannot retrieve unrelated account history or files.
- A provider request contains only the approved task context and no credentials.
- Public project publishing is blocked until the owner reviews and confirms the exact payload.
- Revoking a share prevents subsequent access using the old permission.
- Storage buckets and database policies are private by default and verified with tests for anonymous, authenticated, and cross-user access.
- Audit logs record permission changes without storing raw secrets or unnecessary content.