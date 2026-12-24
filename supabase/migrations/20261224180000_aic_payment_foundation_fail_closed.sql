-- AI Central payment foundation (provider-neutral, fail-closed).
-- No checkout is enabled by this migration.
create schema if not exists private;

create table if not exists private.aic_payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  plan_code text not null references public.aic_subscription_plans(code),
  provider text not null default 'papara' check (provider in ('papara')),
  provider_reference text not null unique,
  provider_payment_id text unique,
  amount_try numeric(12,2) not null check (amount_try > 0),
  currency text not null default 'TRY' check (currency = 'TRY'),
  status text not null default 'pending'
    check (status in ('pending','paid','failed','cancelled','refunded','expired')),
  checkout_url text,
  expires_at timestamptz,
  paid_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists aic_payment_orders_user_created_idx
  on private.aic_payment_orders(user_id, created_at desc);
create index if not exists aic_payment_orders_status_expiry_idx
  on private.aic_payment_orders(status, expires_at) where status = 'pending';
create table if not exists private.aic_payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('papara')),
  provider_event_id text not null,
  order_id uuid references private.aic_payment_orders(id) on delete restrict,
  event_type text not null,
  payload_sha256 text not null,
  processed_at timestamptz,
  received_at timestamptz not null default now(),
  unique(provider, provider_event_id)
);
create table if not exists private.aic_payment_provider_state (
  provider text primary key check (provider in ('papara')),
  enabled boolean not null default false,
  environment text not null default 'disabled' check (environment in ('disabled','sandbox','production')),
  last_verified_at timestamptz,
  updated_at timestamptz not null default now(),
  notes text not null default 'Provider setup and merchant approval are pending.'
);
insert into private.aic_payment_provider_state(provider, enabled, environment, notes)
values ('papara', false, 'disabled', 'Fail-closed until merchant approval, API credentials, callback verification, refund flow, and end-to-end tests are completed.')
on conflict (provider) do nothing;
alter table private.aic_payment_orders enable row level security;
alter table private.aic_payment_events enable row level security;
alter table private.aic_payment_provider_state enable row level security;
revoke all on schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
grant usage on schema private to service_role;
grant all on private.aic_payment_orders, private.aic_payment_events, private.aic_payment_provider_state to service_role;
comment on table private.aic_payment_orders is 'Server-only payment ledger. Never trust browser redirects or client-supplied payment status.';
comment on table private.aic_payment_events is 'Server-only idempotency ledger for verified provider notifications.';
comment on table private.aic_payment_provider_state is 'Server-only provider activation gate; defaults to disabled.';
