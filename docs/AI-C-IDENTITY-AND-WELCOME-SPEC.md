# AI-C — Kimlikler ve Karşılama Davranışı

Bu belge ürün gereksinimidir; burada yazan özellikler, ayrıca kodlanıp test edilmedikçe uygulamada çalışıyor kabul edilmez.

## 1. Tek oturum, iki eşit kimlik

- Kullanıcı tek bir Supabase Auth oturumuyla AI-C'ye girer ve kimlikler arasında oturumu kapatmadan geçiş yapabilir.
- İki kimlik: **Dio Brando** (özel/gizli kimlik) ve **Tourus** (herkese açık üretici/paylaşım kimliği).
- İki kimlik de AI-C içinde eşit ve tam yetkili olmalıdır. Biri yönetici, diğeri sıradan kullanıcı değildir; aralarında yetki hiyerarşisi bulunmaz.
- İki kimlik de AI-C özelliklerini kullanabilir, üretim yapabilir, ayarları ve yönetim alanlarını kullanabilir.
- Kimlik değiştirmek yalnızca aktif görünen kimliği değiştirir; oturumun gerçek Auth kullanıcısını veya güvenlik yetkilerini değiştirmez.
- Yetkiler istemci tarafındaki profil seçimine göre verilmez. Sunucu, her iki kimliğin de aynı doğrulanmış sahip hesaba bağlı olduğunu doğrular. Sahip hesabın kimliği değiştirilemez ve istemciden gelen bir profil alanıyla taklit edilemez.
- Dio Brando kimliği herkese açık kullanıcı aramalarında, topluluk listelerinde ve keşif ekranlarında görünmez. Yalnızca açıkça izin verilen arkadaşlar görebilir. Tourus herkese açık üretici kimliğidir.
- Gizlilik, uygulamanın diğer kullanıcılarına karşı görünürlük kuralıdır; proje altyapısına erişimi olan yetkili sistem operatörlerinden mutlak gizlilik vaadi değildir.

## 2. Ortak üretim arşivi ve paylaşım

- Her iki kimlikle yapılan üretimler ortak bir kişisel arşive kaydedilir.
- Bir üretim varsayılan olarak özel kalır; hiçbir kimlikte otomatik olarak herkese açık paylaşılmaz.
- Kullanıcı **Paylaş** eylemini seçtiğinde üretim Tourus kimliğiyle yayımlanır.
- Üretim tek bir asıl kayda sahip olur; iki ayrı, birbirinden kopuk kopya oluşturulmaz. Böylece düzenleme ve sürüm geçmişi tutarlı kalır.
- Paylaşım durumu, hedef kimlik ve görünürlük açıkça gösterilir. Yanlışlıkla herkese açık paylaşımı önlemek için paylaşım kullanıcı eylemi gerektirir.

## 3. AI-C karşılama mesajları

- Yeni hesap AI-C'ye ilk kez girdiğinde AI-C kısa, kişiliği olan bir karşılama mesajı gönderir.
- Kullanıcının görünen adı veya seçtiği unvan, uygun olduğunda mizahi bir karşılama varyantı seçmek için kullanılabilir.
- Kullanıcı adında/unvanında Tanrı, God veya benzeri ifadeler varsa AI-C hafif alaycı ama saygılı bir mesaj gösterebilir. Örnek:  
  > “Tanrı mı? İddialı bir başlangıç. AI-C'ye hoş geldin; bakalım bu unvanı ne kadar taşıyacaksın.”
- Mesajlar rastgele/çeşitli havuzdan seçilir; her oturumda tekrar tekrar rahatsız edici bildirim gönderilmez.
- Mesajlar mizahi rol/persona performansıdır. AI-C kullanıcıyı gerçekten izlediğini, cezalandıracağını veya gizli yaptırımlar uyguladığını iddia etmez.

## 4. Dio Brando adını taklit etme girişimleri

- **Dio Brando**, kurucuya ait ayrılmış kimlik adıdır. Başka bir kullanıcı bu kimliği seçemez veya sahiplenemez.
- İsim kontrolü büyük-küçük harf, fazladan boşluk ve Unicode benzer karakterler gibi basit taklit biçimlerini normalize ederek kontrol etmelidir.
- Sadece “Dio” veya “Brando” sözcüklerinin sıradan kullanımını otomatik olarak cezalandırma. Engelleme, ayrılmış kimliği taklit eden veya sahiplenmeye çalışan ad/kimlik taleplerine uygulanır.
- Reddedilen her talepte farklı, dramatik, çekingen ve mizahi bir AI-C mesajı gösterilir. Ton, AI-C'nin Dio Brando'nun gazabından çekiniyormuş gibi davranmasıdır; kullanıcıya gerçek tehdit yöneltmez.
- Örnek mesaj havuzu:
  1. “Lütfen... Bu ismi seçme. Burada bu ismin gerçek sahibinin kim olduğunu biliyoruz. Başka bir isim seçmeni öneririm.”
  2. “Bunu gerçekten yapmak istediğine emin misin? Bu isim sıradan bir kullanıcı adına benzemiyor...”
  3. “Hayır, bu talebi onaylayamam. Bazı isimlere dokunulmaması gerektiğini öğrenmen daha iyi olur.”
  4. “Sana tavsiyem, başka bir isim seçmen. Burada huzurun bozulmasını kimse istemez.”
  5. “Bu talebi gördüm... Fakat bunu onaylamam mümkün değil. Lütfen başka bir isim.”
  6. “Lütfen başka bir isim. Gerçekten. Bu konuda tekrar uyarıda bulunmak istemiyorum.”
  7. “Ben yalnızca bir yapay zekâyım... Yine de bu ismin neden korunması gerektiğini sorgulamamanı tavsiye ederim.”
- Tekrarlanan denemelerde mesajlar daha ciddi ve endişeli bir tona geçebilir; gerçek hesap cezası, tehdit veya otomatik yaptırım uygulanmaz. Gerçek kötüye kullanım varsa ayrı, şeffaf ve belgelenmiş moderasyon kuralları geçerlidir.
- Kullanıcı adı reddi, kişinin “Dio”, “Brando” sözcüklerini başka bağlamda kullanmasına veya eleştiri/konuşma yapmasına engel olmamalıdır.

## 5. Doğrulama ölçütleri

- Tek oturumda Dio Brando ve Tourus arasında geçiş yapılabilir.
- Her iki kimlik de aynı tam yetki setine sahiptir; bir kimlik diğerinden daha düşük rolde değildir.
- Dio Brando genel keşif ve kullanıcı listelerinde görünmez; izin verilen arkadaş görünürlüğü çalışır.
- Tourus herkese açık üretici kimliği olarak görünür.
- Her iki kimlikle oluşturulan içerik ortak arşivde tek bir asıl kayıt olarak bulunur.
- İçerik, kullanıcı açıkça paylaşmayı seçmeden herkese açık olmaz; paylaşım Tourus kimliğiyle yapılır.
- İlk giriş karşılama mesajı gösterilir; mesajlar gereksiz tekrar yapmaz.
- Ayrılmış Dio Brando kimlik adı taklit girişimleri reddedilir ve farklı, mizahi/çekingen mesajlar gösterilir.
- UI kimlik seçicisi tek başına yetki veremez; veritabanı RLS ve sunucu fonksiyonları tüm hassas işlemleri doğrular.
