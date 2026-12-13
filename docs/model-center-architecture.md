# AIC Model Center — Architecture Proposal

## Goal
Make AI Central discover, validate, catalogue, and update AI models without requiring a frontend rewrite for every model release. Keep provider integrations separate from model records.

## Recommended first version
Use a small server-side catalogue synchronizer and a provider adapter layer:
- OpenRouter model catalogue: model IDs, names, modalities, context limits, supported parameters, categories, and published pricing.
- Hugging Face Inference Providers catalogue: provider availability/status, model-provider mapping, context, pricing, supported tools/structured output, latency/throughput/uptime where supplied.
- AIC-owned canonical registry in Supabase: normalized model/provider records, source timestamps, validation state, deprecation state, and capability flags.
- A common model execution interface, initially supporting OpenAI-compatible chat endpoints plus native adapters only when required.
- Keep provider credentials on the server. Never put provider secrets or Supabase secret/service-role keys in frontend code, localStorage, or public Git.

## Discovery and update workflow
1. Scheduled sync (start every 6 hours; make interval configurable).
2. Fetch provider catalogues from trusted official APIs.
3. Normalize records into AIC's canonical schema; retain source and last-seen timestamps.
4. Diff against the current registry: new model, changed metadata/pricing/capabilities, unavailable model, deprecated model.
5. Validate candidates: required fields, supported modality, endpoint availability, safe request limits, and a minimal non-sensitive smoke test where a test credential is configured.
6. Update descriptive metadata and pricing automatically after validation.
7. New models enter pending_review; they are visible in the admin Model Center but are not automatically enabled for all users.
8. Mark repeatedly unavailable or removed models degraded / deprecated; do not delete conversation history or silently replace a user's chosen model.
9. Notify the owner with a change summary and source links. Breaking changes, credential changes, new provider connections, and production policy changes require explicit approval.

## Canonical model record
Suggested fields:
- provider_id, model_id, display_name
- input_modalities, output_modalities
- context_length, max_output_tokens
- supports_streaming, supports_tools, supports_vision, supports_json
- input_price, output_price, currency, price_unit
- availability_status, validation_status, deprecated_at
- source, source_updated_at, last_checked_at, last_success_at
- requires_user_credential, credential_mode, region, data_retention_notes

Do not assume a missing price means free. Do not assume a provider's temporary free promotion is permanent. Show pricing timestamp and provider-specific conditions.

## Provider adapter interface
Each provider adapter implements:
- listModels() — fetch provider catalogue when available.
- validateModel(model) — check required capabilities and endpoint health.
- generate(request, credentials) — common chat request/stream response contract.
- getCapabilities(model) — map provider-specific features to AIC's canonical flags.
- getStatus(model) — report healthy/degraded/unavailable without exposing secrets.

The UI talks only to AIC's backend interface, never directly to provider secret endpoints.

## Admin Model Center
- Discoveries: newly found models awaiting review.
- Catalogue: searchable models, provider, modality, price, context, status.
- Connections: connected providers and credential status (never reveal stored secrets).
- Tests: last test time, latency, result, error category.
- Updates: changelog, source, old/new metadata, rollback option.
- Controls: enable/disable model, pin preferred provider, configure fallback order, set sync interval.

## Reliability and safety
- Add timeouts, bounded retries, rate limits, and circuit breakers.
- Fallback only to a model the user/admin has explicitly allowed; never silently switch to a paid model.
- Before routing a request, check modality compatibility, availability, context size, and estimated price.
- Make price/capability metadata freshness visible.
- Do not automatically accept provider terms, connect accounts, create paid resources, or apply schema changes.
- Store user-owned credentials only with a deliberate secure design (server-side encryption, access controls, rotation, deletion); never in browser storage. Prefer OAuth where a provider officially supports it.
- Log metadata and error codes, not raw prompts or credentials by default.

## Important product distinction
A model appearing in a public catalogue does not mean AIC can use it immediately. Execution still requires a compatible endpoint, a valid credential or genuinely free access, provider availability, and acceptance of applicable terms. AIC should clearly distinguish discovered, validated, connected, enabled, and degraded.

## Implementation phases
1. Catalogue foundation: Supabase tables, sync Edge Function, canonical schema, admin review list.
2. First execution adapter: one OpenAI-compatible provider route, streaming chat, connection test, and secure server-side credential handling.
3. Provider expansion: Hugging Face and selected direct provider adapters.
4. Automatic maintenance: scheduled sync, metadata diffs, health checks, alerts, deprecation handling.
5. Advanced routing: user-approved fallback rules, cost guardrails, capability-aware model selection.

## Current status
This document is a proposal. It does not deploy code, create provider accounts, store API keys, or change the live database. The existing AI Central prototype has Supabase authentication/profile/community foundations; a production AI model runtime is not yet deployed.