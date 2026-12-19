# 07 — Backend sınırları ve hata testleri

Bu not [ilk yerel testteki](06-fastapi-sqlite.md) sağlık yanıtını günceller. Yeni sürümde başarılı yanıt yalnızca `{"status":"ok","db":"ok"}` içerir. React artık öğrenci sayısını beklemez. Eski sunucu süreci yeniden başlatılana kadar önceki kodu çalıştırır.

## Hangi veri nereye gidebilir?

| Sınır | Uygulama |
|---|---|
| Tarayıcı → Nginx | React dosyaları ve /api/ herkese açık. Öğrenci sayısı kaldırıldı. |
| Nginx → FastAPI | Compose 8000 portunu host üzerinde yayımlamıyor. Bu, kullanıcı yetkilendirmesi sağlamaz. |
| FastAPI → SQLite | Veritabanı sadece backend'e bağlanır. Sağlık sorgusu iki tablonun varlığını denetler. |
| Ortam → uygulama | Kök .env dosyasını Compose backend'e aktarır. Gizli bilgileri VITE_ ile başlayan değişkenlere veya React koduna koyma. |

Git ve Docker dışlama kuralları yerel ortam, anahtar ve veritabanı dosyalarının yanlışlıkla paylaşılma ihtimalini azaltır. Önceden takip edilen dosyaları veya geçmişi temizlemez. Frontend ve backend dizinlerindeki Docker kuralları ayrı çalışır.

## Sorgular ve hatalar

[db.py](../backend/app/db.py) içindeki sorguda iki soru işareti ve ayrı bir değer çifti var. SQLite değerleri bağlar. Kesme işaretli değerler de metin olarak işlenir. Yeni sorgulara kullanıcı girdisini f-string ile ekleme. Dinamik sıralama sütunu gerekirse önceden tanımlanmış izin listesinden seç. executescript yalnızca sabit başlangıç şemasını alır.

Bağlantıyı açan kod iki sorumluluk taşır. İçteki bağlam işlem başarılıysa commit, hata varsa rollback yapar. Dıştaki closing bağlantıyı kapatır. Yabancı anahtar kontrolü her bağlantıda açılır. WAL başlangıçta etkinleştirilir.

Kilit bekleme eşiği işlem başına 2 saniyedir. Docker sağlık kontrolünün süresi 5 saniye. Bu ayar tüm isteğe zaman sınırı koymaz. Çalışırken tablo eksikse veya depolama hatası varsa sağlık kontrolü genel bir 503 döndürür. Başlangıçta açılamayan veritabanı uygulamanın başlamasını engeller. Sağlık kontrolü yazma iznini veya LLM erişimini sınamaz.

## Testleri tekrarla

PowerShell'de backend klasöründe çalıştır.

```powershell
.\.venv\Scripts\python.exe -B -m unittest discover -s tests -v
```

Sanal ortamın Python'u kullanılır. -B bytecode önbelleğini engeller. -m unittest Python test modülünü çalıştırır. discover testleri bulur, -s tests başlangıç klasörünü seçer, -v her testin adını yazdırır. Başarı durumunda son satır OK olur.

[Testler](../backend/tests/test_backend.py) her seferinde geçici SQLite dosyası oluşturur. FastAPI'yi ASGI üzerinden doğrudan çağırır. Bu yöntem gerçek veriye dokunmadan yanıtları, hataları, bağlantı kapanışını, geri almayı ve parametre bağlamayı sınar. Nginx veya tarayıcı çalıştırmaz.

## Yayına çıkarken

Nginx /api/ için IP başına saniyede 10 istek ve kısa süreli 20 ek istek kabul eder. Aşım 429, 64 KiB üzerindeki gövde 413 üretir. Bu sınırlar doğrudan Uvicorn ve Vite üzerinden yapılan yerel isteklerde uygulanmaz. Aynı IP kullanan sınıflarda sınırı gözden geçir. Yapı tek bir dış Nginx varsayar. Önüne farklı bir proxy koyulursa istemci IP ayarlarını tekrar incele.

- Compose ortamında Nginx yapılandırmasını ve React derlemesini doğrula. Sağlık yanıtında öğrenci sayısı bekleyen eski deploy örneğini yeni yanıta göre değerlendir.
- Kişisel geçmiş ve öğretmen rotaları henüz yok. Eklenirken kimlik ve erişim yetkisini sunucuda doğrula. Öğrenci kimliğini istemciden almak tek başına yeterli değildir.
- Demo HTTP üzerinden çalıştığı için sentetik veriyle kal. Gerçek hesaplar için HTTPS ve yetkilendirme gerekir. LLM çağrıları eklenirken kullanıcı başına kota, zaman aşımı ve adım sınırı ekle.
