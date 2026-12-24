-- Idempotent seed for the official closed-beta community server.
-- The aic_server_bootstrap trigger creates the owner membership and default #general channel.

with owner as (
  select owner_user_id from public.aic_owner_identity
  where singleton=true and owner_user_id is not null
),
existing_server as (
  select s.id from public.aic_servers s, owner o
  where s.owner_id=o.owner_user_id and s.name='AI-Central | Kapalı Beta'
  order by s.created_at limit 1
),
new_server as (
  insert into public.aic_servers(owner_id,name,description)
  select o.owner_user_id,'AI-Central | Kapalı Beta',
    'AI-Central kapalı beta topluluğu: duyurular, öneriler, hata bildirimleri ve genel sohbet.'
  from owner o
  where not exists (select 1 from existing_server)
  returning id
),
server as (
  select id from new_server
  union all
  select id from existing_server
  limit 1
)
insert into public.aic_server_channels(server_id,name,topic,position,read_only)
select s.id,v.name,v.topic,v.position,v.read_only
from server s
cross join (values
  ('duyurular','Resmî beta duyuruları. Yalnızca sunucu yöneticileri yazabilir.',1,true),
  ('oneriler','Özellik fikirlerini ve geliştirme önerilerini paylaş.',2,false),
  ('hata-bildirimleri','Karşılaştığın hataları ve tekrar adımlarını bildir.',3,false)
) as v(name,topic,position,read_only)
where not exists (
  select 1 from public.aic_server_channels c
  where c.server_id=s.id and c.name=v.name
);
