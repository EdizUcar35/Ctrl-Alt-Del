# 09 — Backend kurulumu, test ve yayın kontrolü

[API akışı ve jüri demosu](08-backend-api.md) · [Docker Compose](../docker-compose.yml) · [Model seçimi](adr/0011-model-secimi.md)

## 1. Değişkenler

Kök dizindeki [.env.example](../.env.example) şablondur. Gerçek `.env` dosyası Git dışında kalır. Mevcut sunucu ayarlarının üzerine örnek dosyayı kopyalama.

| Değişken | Açıklama |
|---|---|
| `LLM_BASE_URL` | [Google'ın OpenAI uyumluluk rehberinde](https://ai.google.dev/gemini-api/docs/openai) belirtilen taban adres `https://generativelanguage.googleapis.com/v1beta/openai/`. İstemci sonuna `chat/completions` ekler. |
| `LLM_MODEL` | Takımın ADR-0011 seçimi `gemini-3.5-flash-lite`. Hesaptaki erişimi gerçek model testiyle doğrula. Başka uyumlu sağlayıcı için model, adres ve anahtar birlikte değiştirilir. |
| `LLM_API_KEY` | Sağlayıcı anahtarı. Yalnızca backend'e verilir. Git'e, ekran görüntüsüne, frontend derlemesine veya sohbete ekleme. |
| `DB_PATH` | Compose içinde `/app/data/app.db`, yerelde backend dizininden `../data/app.db`. |
| `HISTORY_API_KEY` | İsteğe bağlı bağımsız gizli anahtar. Boş ya da 32 karakterden kısaysa bireysel geçmiş kapalıdır. Ayarlıysa `Authorization: Bearer <anahtar>` gerekir. Yalnızca güvenilir sunucudan, yerel bağlantı veya HTTPS ile kullan. |

## 2. Windows ve PowerShell

Klonlanan projenin kökünde, yalnızca ilk kurulumda ve `.env` yoksa çalıştır.

```powershell
Copy-Item .env.example .env
```

`Copy-Item` örneği yeni dosyaya kopyalar. Editörde `.env` içine anahtarı gir. Anahtar yoksa profiller, sağlık ve öğretmen özeti çalışır. Sohbette model uyarısı gösterilir.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
```

`Set-Location` klasör değiştirir. `python -m` seçilen modülü çalıştırır. `venv` sanal ortamı kurar. Mevcut ortamı tekrar oluşturman gerekmez. `pip install -r` listelenen bağımlılıkları kurar, `pip check` sürüm uyumunu denetler. Python 3.12 önerilir.

```powershell
$env:DB_PATH = '../data/app.db'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --env-file ../.env --host 127.0.0.1 --port 8000
```

`$env:DB_PATH` bu terminalde Docker yolunun yerine yerel yolu seçer. Uvicorn `--env-file` ile eksik değişkenleri okur. `app.main:app` uygulamayı, `--host` ve `--port` adresi belirler. `.env` henüz yoksa `--env-file ../.env` bölümünü çıkar. Sunucu zaten çalışıyorsa yeniden başlatmadan ikinci bir kopya açma. Kendi terminalinde Ctrl+C ile durdurabilirsin.

## 3. Çevrimdışı testler

İkinci bir terminalde `backend` içinden çalıştır.

```powershell
.\.venv\Scripts\python.exe -B -m unittest discover -s tests -v
```

`-B` bytecode yazmayı kapatır. `unittest discover` testleri bulur. `-s tests` dizini seçer, `-v` her testin sonucunu gösterir. Node.js kuruluysa 51 test çalışır. Node.js yoksa frontend akış testi atlanır. [İkinci tur kontrolleri](10-ikinci-tur.md) bu testi açıklar. Testler gerçek model kotası harcamaz. Her test ayrı geçici veritabanı kullanır. Sağlayıcı HTTP yanıtları yalnız testlerde taklit edilir.

## 4. Linux sunucuda güncelleme

Önce kodun sunucunun takip ettiği dala alındığını doğrula. Sunucuda Compose dosyasının bulunduğu klasörde, mevcut kurulumda veritabanı varsa şema güncellemesinden önce yedek al.

```bash
docker compose exec -T backend python -c "import sqlite3,time; src=sqlite3.connect('file:/app/data/app.db?mode=ro',uri=True); dst=sqlite3.connect('/app/data/backup-'+str(time.time_ns())+'.db'); src.backup(dst); dst.close(); src.close()"
```

`exec` çalışan backend içinde komut çalıştırır, `-T` etkileşimli terminal açmaz. `python -c` kısa Python komutunu yürütür. Varsayılan Compose yolu kullanılır. Kaynak salt okunur açılır. SQLite backup, WAL açıkken tutarlı bir kopya alır. `./data` altında oluşan yedeği ayrıca güvenli bir konumda sakla.

```bash
git pull --ff-only
docker compose config --quiet
docker compose up -d --build backend
docker compose up -d --build --force-recreate web
docker compose ps
curl -fsS http://localhost/api/health
curl -fsS http://localhost/api/students
curl -fsS http://localhost/api/teacher/summary
```

- `git pull --ff-only` uzak dalı alır, geçmiş ayrıştıysa durur. İlk kurulum veya farklı dal için takımın yayın akışını kontrol et.
- `config --quiet` ayarları ekrana dökmeden denetler. `up` servis başlatır. `-d` arka planda çalıştırır, `--build` imajı derler. `--force-recreate web` Nginx'i güncel backend adresiyle yeniden başlatır. Bu sırada kısa kesinti olabilir.
- `ps` servis durumunu gösterir. `curl` HTTP isteği yapar. `-f` HTTP hatasında başarısız döner, `-sS` ilerlemeyi gizler ve hatayı gösterir.
- Sağlık yanıtı `{"status":"ok","db":"ok"}` olmalı. Öğrenci sayısı artık burada dönmez. Boş sınıf özeti üç boş dizi döndürür.
- `.env` güncellenirse `docker compose up -d --force-recreate backend web` servisleri yeni ayarlarla yeniden oluşturur. Veritabanı bağlanan `./data` klasöründe kalır.

## 5. Gerçek model testi

### Yaş profilleri için canlı prova

Yeni profiller yalnız boş öğrenci tablosuna eklenir. Mevcut demo verisini korumak için Ediz yayın öncesi yedeği ve doğru ortamı kontrol eder. Sunucuda yeni imaj ve temiz demo veritabanı hazır olduğunda `GET /api/students` dört profil döndürmeli. Sınıf değerleri Deniz 11, Elif 8, Can 14 ve Ada 3 olmalı.

Ada ve Can ile ayrı ayrı “Dirseğim bir yükü nasıl kaldırıyor?” diye sor. Ada için günlük örnek, en fazla on kelimelik cümleler ve tek adım beklenir. Can için tork veya moment kolu gibi kavramlar ve bir analiz sorusu beklenir. Bir yanlış cevap gönder. İpucu doğru cevabı açıklamamalı. Elif için terimler ilk kullanımda açıklanmalı, Deniz için gerekçe istenmeli. Bunlar modele verilen talimatlardır. Otomatik testler talimatın doğru sınıfa gittiğini denetler. Üretilen dil canlı provada değerlendirilir.

[Çok turlu doğrulama ve beklenen sonuçlar](12-final.md)

```bash
docker compose exec -T backend python -m app.check_model
```

Bu komut gerçek API kotasını kullanır. [Kontrol modülü](../backend/app/check_model.py) sentetik veriyle bir ders başlatır, araçları çağırır ve sorunun geçici SQLite dosyasına kaydedildiğini kontrol eder. Sınıf istatistiklerini değiştirmez. Sonrasında gerçek ekranda bir yanlış, bir doğru cevapla değerlendirmeyi doğrula. Vite geliştirme ortamında `VITE_USE_MOCK` true olmamalı.

## 6. Sorun giderme ve sınırlar

[Araç reddi ve sağlayıcı hata kayıtlarını inceleme](11-arac-hatalari.md)

| Belirti | Kontrol |
|---|---|
| API 502 | `docker compose logs --tail 60 backend` son 60 kaydı gösterir. Veritabanı dizinine yazma iznini ve imajın içindeki `app/data` dosyalarını kontrol et. |
| Model yapılandırılmamış | Compose'a verilen dizinde `.env` bulunduğunu kontrol et. Model, adres veya anahtar eksik olabilir. |
| Sağlık başarılı, sohbet hata veriyor | Anahtar yetkisi, kota, model adı ve araç çağırma desteği için gerçek model testini çalıştır. |
| 413, 415 veya 429 | JSON gövdesi 16 KiB sınırını aşmış, içerik türü yanlış veya aynı istemci 60 saniyede 60 yazma isteğini aşmış olabilir. Nginx arkasında istekler ortak IP olarak sayılabilir. |
| 404 ile eski soru | Soru tüketilmiş, süresi dolmuş veya başka bir öğrenciye ait olabilir. Yeni konu ile başla. |

Model isteğinin ağ zaman aşımı 60 saniye. Geçici hata durumunda en fazla üç yeniden deneme var. SSE turu için 150 saniye, sekiz model adımı ve süreç başına altı eşzamanlı ders sınırı uygulanır. Geçersiz araç çıktısı sınırlı adım içinde yeniden istenir.

Bu bir sentetik profil demosudur. Profil seçimi, profil düzenleme ve toplu öğretmen özeti açık rotalardır. Geçmiş anahtarı kullanıcı girişi sağlamaz. Gerçek öğrenci verisi kullanma. Serbest metin filtresi tüm kişisel ifadeleri tanıyamaz. Mesajlar değerlendirme veya anlatım için yapılandırılan sağlayıcıya gönderilir. Gerçek kullanıma geçmeden önce HTTPS, kullanıcı ve rol doğrulaması, hesap başına kota ve veri saklama politikası gerekir.

Önceki [07 numaralı not](07-guvenlik-ve-testler.md) geliştirme sırasında denenmiş Nginx kurallarını anlatır. Ortak yapılandırmada o kurallar yer almıyor. Bu sürümün etkin yazma sınırları Python katmanındadır.
