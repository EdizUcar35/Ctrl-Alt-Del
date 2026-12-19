# Frontend — Ctrl Alt Del

React + Vite + Tailwind CSS. Öğrenci seçimi, öğrenme, profil ve sınıf özeti ekranları. Router, grafik paketi veya yeni runtime bağımlılığı yok. Gerçek öğrenme akışı FastAPI'nin SSE olaylarına bağlıdır.

## Windows PowerShell 5.1 (frontend klasöründe)

```powershell
npm.cmd ci
$env:VITE_USE_MOCK = 'true'
npm.cmd run dev
```

Mock yalnızca geliştirme sunucusunda çalışır ve üstte uyarı gösterir. Örnekler sabittir, gerçek agent veya gerçek ölçüm değildir. Gerçek backend (localhost:8000) için Vite'ı Ctrl+C ile durdurup yeniden başlat:

```powershell
$env:VITE_USE_MOCK = 'false'
npm.cmd run dev
```

Production:

```powershell
$env:VITE_USE_MOCK = 'false'
npm.cmd run build
Get-ChildItem .\dist\assets -Filter '*.js' | Select-String -SimpleMatch '(mock)' | Select-Object Path,LineNumber
npm.cmd test
```

Normal production build'de `import.meta.env.DEV` false olduğundan mock yolu kapalıdır. Backend hatasında otomatik mock dönüşü yoktur. Mock kaynak dosyası sadece lokal geliştirme için korunur; üretim bundle'ında örnek yanıt bulunmaması ayrıca kontrol edilmelidir. `package.json` yalnızca test komutunu tanımlar; bağımlılık ve lock dosyası değişmedi. Vite preview kullanırken API proxy desteğini kontrol et; production davranışını Nginx üzerinden doğrula.

## Dosya haritası

| Dosya | Görev |
|---|---|
| `src/App.jsx` | Öğrenci seçimi, sekmeler, profil tutarlılığı, oturumun sekmeler arasında korunması |
| `src/main.jsx` | Mevcut React başlangıcı, değiştirilmedi |
| `src/index.css` | Ortak renk, responsive, focus ve okunabilirlik |
| `src/api.js` | JSON API ve HTTP hata ayrıntıları |
| `src/useAgentStream.js` | POST SSE, oturum kimliği, tek aktif istek, istek durdurma ve terminal durumlar |
| `src/streamProtocol.mjs` | SSE ayrıştırma, olay eşleme ve turun son durumunu belirleme |
| `src/profileValidation.mjs` | Profil giriş sınırları; backend nihai doğrulamayı yapar |
| `src/screens/Learn.jsx` | Anlatım, analoji sınırı, soru, geri bildirim, agent adımları ve sesli okuma |
| `src/screens/Profile.jsx` | İlgi alanı ve tercih formu, kayıt sonucu |
| `src/screens/Teacher.jsx` | Toplu sınıf verileri, deneme sayısı, az veri ve boş durum |
| `src/mock.js` | Geliştirme amaçlı etiketli test verileri |
| `tests/frontend.test.mjs` | Bağımlılıksız protokol ve form testleri |

## Backend sözleşmesi (914db28 temel sürümü)

- GET `/api/students`: profil dizisi; PATCH `/api/students/{id}`: `interests`, `preferences`; başarılı yanıtta güncel profil.
- GET `/api/teacher/summary`: `by_analogy[{domain,rate,n}]`, `by_length[{bucket,rate,n}]`, `weak_concepts[{concept,wrong}]`. `rate` 0–1.
- POST `/api/chat`: `{student_id,session_id,message}`. Mesaj 1–800 karakter. İlk istek `session_id:null`.
- SSE: `data: {JSON}\n\n`; `type` alanı. `tool_call`/`tool_result`, `explanation`, `check_question`, `evaluation`, `safety`, `handoff`, `error`, `done`.
- `check_question` içinde yeni 32 karakter hex `session_id`; sonraki istek cevabı bu ID ile gönderir. Önceki ID tekrar kullanılmaz.
- Doğru cevap, handoff, safety ve bağlantı hatası sonrasında yeni konu gerekir. Yanlış cevap sonrası yeni soru veya handoff gelmezse akış başarısız sayılır. `error` ile `handoff` beraber geldiyse tek kart gösterilir. Kesintide otomatik tekrar yapılmaz (aynı soruyu tüketme riski).
- Araç adımları frontend'de üretim sırasında uydurulmaz; sunucu olayları gösterilir. Bilinmeyen araç adı olduğu gibi gösterilir.
- Profil: en fazla 8 ilgi alanı; her biri 2–40 karakter. Tercihler `kisa_parcalar`, `ornekle_basla`, `sesli_okunsun` (boolean). Sağlık/kimlik verisi alınmamalı. Backend doğrulaması korunur.

## Geliştirme testleri

Mock modunda herhangi bir konu ile örnek ders aç. Yanlış cevaplarda örnek alternatifler, `destek noktası` cevabında tamamlanma, üç yanlışta handoff; `/test-safety` ve `/test-error` yalnızca mock test komutlarıdır. Profil kaydı mock süreci boyunca tarayıcı belleğindedir; sayfa yenilenince gerçek kalıcılık beklenmez.

## Canlı teslim kontrolü (Kişi A / C)

- [ ] Backend gerçek LLM ve veritabanı ile çalışıyor; gerçek soru/yanlış/doğru/handoff test edildi.
- [ ] Kontrol sorusunun `session_id` alanı, SSE `done` olayı ve istatistik artışı doğrulandı.
- [ ] Güncel main commit'inden Docker frontend build edildi; mock kapalı.
- [ ] Nginx `/api/` proxy buffering kapalı, yeterli timeout, `text/event-stream` gözlendi.
- [ ] Gerçek .env ve anahtarlar repoda/bundle'da yok; `VITE_` değişkenlerinde secret yok.
- [ ] 360/390/768/1440 px ekranlarda taşma, klavye focus ve ses durdurma test edildi.
- [ ] `http://group13.gdgoncampusyu.com` ve `/api/health` canlıda erişilebilir.
- [ ] Public repo, kök README şablonu, teslim formu, 5 dakikalık demo hazır. Resmi code freeze saatini organizasyondan teyit et (ilk rehber 19:00).

Tasarım, tanı veya kalıcı öğrenme etiketi kullanmaz. Mevcut Lexend tercihi korunur; yüklenemediğinde sistem fontu kullanılır. Sınıf ölçümleri nedensellik iddiası değildir.

## Görünüm, okuma ve yaş profilleri

- Ay/güneş düğmesi açık ve siyaha yakın koyu tema arasında geçiş yapar; kayıtlı tercih yoksa açık tema kullanılır.
- Aa (Görünüm ve okuma) panelinde okunaklı yazı, büyük yazı, sesli okuma, adım adım gösterim ve sakin görünüm tercihleri vardır. Öğrenci başına `localStorage` kullanılır; backend profiline yeni alan gönderilmez. Bunlar tanı veya öğrenme etiketi değildir.
- Sınıf etiketi ve arayüz dili API'deki `grade` değerine göre değişir. Dört demo profilinin canlıda görünmesi backend seed güncellemesine bağlıdır. Yaşa göre AI anlatımı backend prompt'larının sorumluluğundadır. Yerel mock profilleri ve yanıtları sadece örnektir.
- Sesli okuma tarayıcının konuşma motorunu kullanır; Türkçe sesin varlığı cihazdan cihaza değişir. Manuel Dinle ve adım adım gösterim açıkken otomatik okuma yapılmaz.
- Kaldıraç çizimi sabit öğretim materyalidir, AI yanıtı değildir. Hareketi kullanıcı başlatır; sakin görünüm ve sistemin hareket azaltma ayarı hareketi engeller.
- Ek testler: `node --test tests/a11y.test.mjs`. Tüm testler: `npm test`.

## Son frontend doğrulamaları

- Tüm frontend testleri: `npm test` (Windows PowerShell: `npm.cmd test`).
- Kaldıraç görseli yalnızca `generate_check_question` araç sonucunun kanonik kavramı `Vücut kaldıraçları` olduğunda gösterilir; genel müfredat adı tek başına yeterli değildir.
- Yerel mock öğrenci kimlikleri backend seed ile aynıdır. Mock erişilebilirlik tercihleri canlı API tercihlerinden ayrı anahtarlarla saklanır.
- Eksik kontrol sorusu, oturum kimliği veya `done` olayı başarılı ders olarak kabul edilmez. Hatalı bilinen SSE olayları arayüzde işlenmeden reddedilir.
