# AIC AI Workspace — Secure Data and Provider Design

**Status:** historical architecture proposal, superseded by the live implementation snapshot below (2026-12-30).

The AI Workspace and provider gateway are deployed. Live functions: `ai-gateway` v7 and `ai-chat` v6. Implemented: private per-user AI conversations/messages, model catalogue, single/parallel model calls (up to three), atomic rolling-hour quotas, user-managed provider API-key storage through Supabase Vault, and honest missing-credential/provider errors. The gateway has OpenAI, Anthropic, Gemini and OpenRouter adapters. No saved user-provider connection or successful live generation has been verified.

The actual deployed tables are `aic_ai_conversations`, `aic_ai_messages`, `aic_user_provider_connections`, and related private Vault RPCs; the generic schema below remains a historical design outline, not a migration to apply.

## 1. Product behavior

The AI Workspace should support:
- Private conversations and message history.
- A model/provider selector that only lists providers actually connected and available.
- A user-approved handoff to another AI or specialist agent.
- A visible record of which provider/agent received which task context.
- Per-run context permissions; agents must not automatically read the user's full conversation history, profile, files, or other projects.
- Clear errors when a provider is unavailable, rate-limited, or not authorized.

Do not display a fake assistant response or claim a model is connected until a real provider response is received.

## 2. Provider connection rules

- Use official provider OAuth/authorization flows where the provider supports them.
- Where an API key is the only supported method, collect it only through a secure server-mediated connection flow and store it in an encrypted secret store. Never store it in browser localStorage, a public table, HTML, logs, or Git.
- The database-facing `provider_connections` table stores connection metadata only; it must never contain raw access tokens, refresh tokens, API keys, passwords, cookies, or session data.
- Do not attempt to reuse consumer chat subscriptions as API access. A consumer subscription does not automatically include API credits or API authorization.
- Provider availability, OAuth support, account age requirements, and terms must be verified before enabling a connector. Where an account or contract requires an adult/legal representative, that requirement must be respected.

## 3. Proposed data model

The following is a design outline, not an applied migration.

### `public.conversations`

- `id uuid primary key`
- `owner_id uuid references auth.users(id)`
- `title text`
- `created_at timestamptz`
- `updated_at timestamptz`

Private by default. Only the owner can read, create, update, or delete a conversation.

### `public.messages`

- `id uuid primary key`
- `conversation_id uuid references public.conversations(id)`
- `owner_id uuid references auth.users(id)`
- `role text check in ('user','assistant','tool')`
- `content text`
- `provider text null`
- `created_at timestamptz`

Users may read messages in their own conversations and insert only their own `user` messages. Assistant and tool messages are written by a trusted server function after a provider response or tool execution. A browser must not be able to impersonate an assistant or tool.

### `public.provider_connections`

- `id uuid primary key`
- `owner_id uuid references auth.users(id)`
- `provider text`
- `display_name text`
- `connection_method text check in ('oauth','api_key')`
- `status text check in ('pending','active','revoked','error')`
- `created_at timestamptz`
- `updated_at timestamptz`

This table contains metadata only. Secret references and encrypted credentials belong in a server-only secret store or private schema, never in a client-readable row.

### `public.agent_runs` and context grants

Each multi-agent task should have a run record with owner, status, selected agents, and timestamps. A separate context-grant record should identify the exact conversation messages/files/project references approved for that run. The server must reject any attempt by an agent to read context outside those grants.

## 4. RLS and server boundary

- Enable RLS on every exposed table.
- Use `auth.uid()` ownership checks and the beta-access helper from the closed-beta rollout.
- Keep provider credentials and admin secrets outside exposed schemas.
- The Edge Function verifies the caller's JWT, active beta access, conversation ownership, provider connection status, and requested context grants before calling a provider.
- Only the server writes assistant/tool messages and final agent-run status.
- Enforce per-user quotas, payload-size limits, timeouts, and rate limits server-side.
- Treat provider output and tool output as untrusted data. Never execute arbitrary code returned by a model.
- Log provider, request ID, latency, token usage when available, and safe error codes; do not log message bodies or credentials by default.

## 5. Consent flow for AI collaboration

Before a second model/agent receives context, show:
1. Which provider or agent will receive the task.
2. Which selected messages/files/project data will be sent.
3. What action it may perform (read-only analysis, draft, or a specific permitted tool).
4. Whether data leaves AIC and which provider receives it.

Require a user action for each new external handoff or a clearly scoped reusable permission. Revocation must prevent future access; it cannot retract data already sent to an external provider.

## 6. Implementation sequence

1. Create and test conversation/message tables with owner-only RLS.
2. Add a server-side message endpoint that checks beta access and ownership.
3. Add one provider adapter after its official API and account requirements are verified.
4. Add secure provider connection and secret storage.
5. Add context grants and multi-agent orchestration only after single-provider chat is secure.
6. Remaining work: per-task context-grant ledger, consent UI for every new external handoff, provider usage/latency reporting where available, and independent cross-account privacy tests.

Provider adapters are deployed, but actual provider generation remains unverified until an eligible credential is connected and one real request succeeds. Do not label a provider as connected solely because its model catalogue loads.
