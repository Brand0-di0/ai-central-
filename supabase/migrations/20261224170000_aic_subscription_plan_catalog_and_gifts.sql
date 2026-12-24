-- Subscription catalog remains dormant until the owner explicitly enables sales.
create table if not exists public.aic_subscription_plans (
  code text primary key check (code in ('free','plus','ultra')),
  name text not null,
  tagline text not null,
  monthly_price_try numeric(10,2),
  currency text not null default 'TRY' check (currency = 'TRY'),
  features jsonb not null default '[]'::jsonb,
  sales_enabled boolean not null default false,
  display_order smallint not null,
  updated_at timestamptz not null default now()
);
alter table public.aic_subscription_plans enable row level security;
revoke all on public.aic_subscription_plans from anon, authenticated, public;
grant select on public.aic_subscription_plans to anon, authenticated;
drop policy if exists "subscription plan catalog is readable" on public.aic_subscription_plans;
create policy "subscription plan catalog is readable"
on public.aic_subscription_plans for select to anon, authenticated using (true);

insert into public.aic_subscription_plans
(code,name,tagline,monthly_price_try,features,sales_enabled,display_order)
values
('free','Starter','AI Central''ı keşfet ve temel topluluk özelliklerini kullan.',null,
 '["Temel profil ve topluluk erişimi","Proje alanı ve temel araç kataloğu","Kullanıcının kendi AI sağlayıcı bağlantıları","Standart kullanım sınırları"]'::jsonb,false,1),
('plus','Plus','Daha geniş çalışma alanı ve üretim araçları.',null,
 '["Starter özelliklerinin tamamı","Genişletilmiş proje ve çalışma alanı limitleri","Çoklu AI çalışma alanı özellikleri","Gelişmiş topluluk ve üretim araçları","Öncelikli özellik erişimi"]'::jsonb,false,2),
('ultra','Ultra','Yoğun üretim ve gelişmiş kontrol isteyenler için.',null,
 '["Plus özelliklerinin tamamı","En yüksek platform limitleri","Gelişmiş otomasyon ve proje araçları","Yeni özelliklere erken erişim","Gelişmiş yönetim ve analiz araçları"]'::jsonb,false,3)
on conflict (code) do update set
 name=excluded.name, tagline=excluded.tagline, features=excluded.features,
 sales_enabled=false, display_order=excluded.display_order, updated_at=now();

alter table public.beta_entitlements drop constraint if exists beta_entitlements_plan_check;
alter table public.beta_entitlements add constraint beta_entitlements_plan_check
check (plan = any (array['pro'::text,'plus'::text,'ultra'::text]));
