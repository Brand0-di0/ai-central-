begin;
create index if not exists aic_servers_owner_idx on public.aic_servers(owner_id);
commit;