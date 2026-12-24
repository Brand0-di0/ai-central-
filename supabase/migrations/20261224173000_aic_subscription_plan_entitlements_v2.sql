alter table public.aic_subscription_plans
  add column if not exists limits jsonb not null default '{}'::jsonb,
  add column if not exists billing_period text not null default 'month' check (billing_period in ('month','year','lifetime')),
  add column if not exists is_featured boolean not null default false,
  add column if not exists updated_by uuid references auth.users(id);

update public.aic_subscription_plans set
 tagline = case code
  when 'free' then 'AI Central''ı keşfetmek, topluluğa katılmak ve kendi AI araçlarını bağlamak için.'
  when 'plus' then 'Düzenli üretim yapanlar, birden fazla AI ile çalışanlar ve projelerini büyütenler için.'
  when 'ultra' then 'Yoğun üretim, gelişmiş iş akışları ve profesyonel ölçekte platform kullanımı için.'
 end,
 features = case code
  when 'free' then '["Temel profil, topluluk akışı, yorumlar ve beğeniler","Arkadaşlıklar, mesajlaşma ve sunucular","Kişisel proje alanı ve temel proje paylaşımı","Kullanıcının kendi hesabıyla bağladığı AI sağlayıcıları","Temel AI sohbeti ve model kataloğu","Temel gizlilik ayarları ve hesap veri dışa aktarma","Standart hız ve adil kullanım sınırları","Topluluk geri bildirim ve beta özelliklerine erişim"]'::jsonb
  when 'plus' then '["Starter planındaki tüm özellikler","Daha yüksek AI çalışma alanı ve sohbet kullanım limitleri","Çoklu AI çalışma alanında daha geniş eşzamanlı kullanım","Gelişmiş proje alanı, proje paketleri ve sürüm takibi","Daha fazla otomasyon akışı ve zamanlanmış görev","Gelişmiş topluluk gönderileri ve medya araçları","Öncelikli iş kuyruğu ve daha hızlı platform işlemleri","Gelişmiş kişisel düzenleme ve üretkenlik araçları","Plus planı hediye hakkı ve hesap bazlı avantajlar"]'::jsonb
  when 'ultra' then '["Plus planındaki tüm özellikler","En yüksek AI çalışma alanı ve sohbet kullanım limitleri","Genişletilmiş çoklu AI eşzamanlı çalışma kapasitesi","Gelişmiş otomasyon ve karmaşık proje iş akışları","Daha yüksek proje, dosya ve medya limitleri","Gelişmiş analiz, dışa aktarma ve proje yönetimi araçları","Yeni platform özelliklerine erken erişim","En yüksek öncelikli platform iş kuyruğu","Gelişmiş ekip ve topluluk yönetimi araçları"]'::jsonb
 end,
 limits = case code
  when 'free' then '{"ai_messages_per_day":30,"parallel_models":1,"active_projects":3,"automations":2,"project_storage_mb":250,"community_upload_mb":50}'::jsonb
  when 'plus' then '{"ai_messages_per_day":300,"parallel_models":4,"active_projects":25,"automations":25,"project_storage_mb":5120,"community_upload_mb":50}'::jsonb
  when 'ultra' then '{"ai_messages_per_day":1500,"parallel_models":10,"active_projects":100,"automations":100,"project_storage_mb":25600,"community_upload_mb":50}'::jsonb
 end,
 is_featured = (code = 'plus'),
 sales_enabled = false,
 updated_at = now();

create index if not exists aic_subscription_plans_display_order_idx
  on public.aic_subscription_plans(display_order);
