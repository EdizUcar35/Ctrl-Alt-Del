# 12 — Agent doğrulaması ve jüri provası

## Modelin yaptığı işi nasıl gösteririz?

Deniz ile dirseğin nasıl çalıştığını sor. Ağ panelinde `POST /api/chat` yanıtındaki olayları izle. Profil ve müfredat iki ayrı araçtır. Model bunları aynı adımda veya sırayla isteyebilir. İkisi tamamlanınca sunucu izinli kavram ve alanları soru aracına verir. Anlatım, biyolojik sınır, soru ve özel değerlendirme ölçütünü model üretir. Ölçüt açık API yanıtına eklenmez.

Yanlış cevap ver. Modelin değerlendirme ve kayıt çağrılarından sonra aynı kavramı başka bir bağlamda görmelisin. Yeni soruya gerekçeli doğru yanıt ver. Öğretmen özetindeki değişimi göster. Öğrenme geçmişini sınamak için aynı öğrenciyle yeni ders aç.

## Yeni ders geçmişten ne öğreniyor?

Sunucu son sekiz denemede her ilgi alanı için doğruya artı, yanlışa eksi puan verir. En yeni denemenin ağırlığı 8, sekizincinin 1’dir. Alanlar bu puanla sıralanır. Son seçimi model yapar. Aynı zincirde kullanılan alanlar çıkarılır. Günlük örnekler ilk turdan itibaren seçilebilir. İlgi alanında doğal bir eşleşme yoksa model günlük bir örnek seçer. Ölçümlerde gerçekten seçilen alan kaydedilir.

İlk cümlede tanım, ardından kısa bir benzetme istenir. Üniversite anlatımı 60 kelimeyi aşarsa yeniden üretilir. Bir soruyu aynen geri yazan veya “kas çeker çünkü kas” gibi döngüsel bir yanıt veren öğrenciye model doğru derse sunucu yeniden değerlendirme ister. Bir başka ifadeyle yapılan tekrarın anlaşılması, benzetmenin yapısal doğruluğu ve metnin en fazla yarısını kaplaması modelin talimatlara uymasına bağlıdır. Model yeniden eğitilmez. Başarı oranı nedensellik veya kalıcı öğrenme kanıtı değildir.

## Kanıtı nasıl tekrarlarız?

Backend dizininde `python -B -m unittest discover -s tests -v` önbellek yazmadan testleri bulur ve tek tek raporlar. Proje kökünde `node --test frontend/tests/frontend.test.mjs` istemci testlerini çalıştırır. Otomatik testte sağlayıcının HTTP cevabı taklit edilir. Eşzamanlı iki kayıt, başarısız yazmada geri alma, süre aşımı, tekrar gönderim, öğrenci ayrımı ve gerçek SQLite özetleri sınanır.

Çalışan backend imajı güncellendikten sonra sunucudaki proje kökünde şu komutlar gerçek kota kullanır.

```sh
git rev-parse --short HEAD
docker compose exec -T backend python -m app.check_model
docker compose exec -T backend python -m app.check_model --three-wrong
```

İlk komut depodaki kısa kayıt kimliğini verir. Çalışan imajın aynı sürüm olduğunu tek başına kanıtlamaz. `exec -T` çalışan serviste etkileşimli terminal açmadan komut çalıştırır. `python -m` modülü başlatır. Varsayılan test soru ve geçici SQLite kaydını kontrol eder. Son komut ayrı bir geçici veritabanında üç kez “Bilmiyorum, açıklayamıyorum.” cevabını gönderir. Üç farklı alan, üç sıralı yanlış kayıt, eski kimliklerin tüketilmesi ve öğretmene yönlendirme beklenir. Aksi halde komut hata verir. Bu test agent katmanını sınar. Tarayıcı, Nginx ve doğru cevabın anlamını ayrıca canlı demoda kontrol et.

## Sınırlar ve hata durumları

- Model erişilemezse ders üretilmez. HTTP 200 akışın başladığını gösterebilir. Son olayları kontrol et. Teknik hatada `error` ve `done`, üçüncü yanlışta `handoff` ve `done` gelir. Öğretmene otomatik mesaj gitmez.
- Kayıt öncesinde hata olursa soru süresi dolana kadar kullanılabilir. Kayıttan sonra yeni örnek üretilemezse önceki deneme kalır. Aynı kimlik ikinci bir puan oluşturamaz. Eşzamanlı istekler yine de model kotası tüketebilir.
- Şema ve benzerlik kontrolleri her bilimsel hatayı ya da komut enjeksiyonunu yakalayamaz. Araç izinleri, öğrenci seçimi ve kayıt işlemi sunucuda denetlenir. Model SQL çalıştıramaz.
- Demo profilleri, profil düzenleme ve öğretmen özeti açıktır. Özel geçmiş anahtarı kullanıcı girişi sağlamaz. Gerçek öğrenciler için kimlik doğrulama ve rol denetimi gerekir. Serbest metin sağlayıcıya gönderilebildiği için kişisel veri girme.
