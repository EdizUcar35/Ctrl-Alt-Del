# 06 — FastAPI'yi başlatma ve SQLite'ı doğrulama

[Python ortamı](05-python-ortami.md) hazır olmalı. İki PowerShell terminalini de klonlanan projenin `backend` klasöründe aç. Sunucu zaten açıksa ikinci bölüme geç.

## 1. Birinci terminalde sunucuyu çalıştır

```powershell
$env:DB_PATH = '../data/app.db'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

- `$env:DB_PATH` geçerli terminalin ortam değişkenidir. O terminalden başlayan Python bu değeri devralır. Yeni terminalde sunucuyu başlatırken tekrar ayarla.
- `..` bir üst klasördür. `backend` içinden `../data/app.db` proje kökündeki `data/app.db` dosyasını gösterir.
- `-m uvicorn` sanal ortamdaki HTTP sunucusunu başlatır.
- `app.main:app` ifadesinde ilk bölüm [app/main.py](../backend/app/main.py) modülü, son bölüm FastAPI nesnesidir.
- `--host 127.0.0.1` yalnızca yerel bağlantıları kabul eder. `--port 8000` portu seçer.

`Application startup complete.` başlangıcın tamamlandığını bildirir. Kendi terminalinde başlattığın süreci Ctrl+C ile durdurabilirsin. Port kullanımda hatası alırsan önce çalışan sunucunun sağlık adresini kontrol et.

### Başlangıçta neler olur?

1. FastAPI `lifespan` fonksiyonunu çalıştırır. `yield` öncesinde `init_db()` çağrılır.
2. [db.py](../backend/app/db.py) eksik klasörü oluşturur, SQLite bağlantısını açar ve gerekli ayarları yapar.
3. `CREATE TABLE IF NOT EXISTS` eksik tabloları oluşturur. Mevcut tablolara sonradan yeni sütun eklemez.
4. `students` profilleri, `attempts` öğrenme denemelerini tutar. `attempts.student_id` alanı `students.id` alanına bağlanır. `foreign_keys=ON` bağlantı bazında ilişkiyi uygular.

## 2. İkinci terminalde API'yi test et

```powershell
$base = 'http://127.0.0.1:8000'
$health = Invoke-RestMethod -Uri "$base/api/health"
$health
$docs = Invoke-WebRequest -Uri "$base/docs"
$docs.StatusCode
$docs.Content -match 'Ctrl Alt Del API - Swagger UI'
$schema = Invoke-RestMethod -Uri "$base/openapi.json"
$schema.info.title
$schema.paths.'/api/health'.get.operationId
```

`$base` ortak adresi saklar. `-Uri` istek adresini belirtir. `Invoke-RestMethod` JSON'u PowerShell nesnesine çevirir. `Invoke-WebRequest` sayfanın HTTP yanıtını getirir. Nokta ile bir özelliğe erişiriz. `-match` içerikte belirtilen ifadeyi arar.

| Kontrol | İlk testte alınan sonuç | Ne öğrendik? |
|---|---|---|
| [Sağlık](http://127.0.0.1:8000/api/health) | `{"status":"ok","db":"ok","students":0}` | API, öğrencileri SQLite üzerinden sayabildi. |
| [Swagger](http://127.0.0.1:8000/docs) | `200` ve `True` | HTML döndü ve Swagger başlığı bulundu. |
| [OpenAPI](http://127.0.0.1:8000/openapi.json) | `Ctrl Alt Del API`, `health_api_health_get` | GET sağlık işlemi API tanımına eklendi. |

Sağlık rotası `SELECT COUNT(*) FROM students` ile öğrenci sayısını alır. `fetchone()[0]` ilk satırın ilk değerini seçer. Örnek öğrencileri ekledikten sonra sayının değişmesini bekleriz. Bu kontrol LLM'e istek göndermez.

**Tarayıcıda dene** · Swagger sayfasında GET /api/health satırını aç, Try it out ve Execute düğmelerine sırayla bas. Yanıt kodunu ve öğrenci sayısını kontrol et. Otomatik testte HTML kontrol edildi, tarayıcı etkileşimi denenmedi.

## 3. Veritabanını salt okunur incele

```powershell
.\.venv\Scripts\python.exe -B -c "import sqlite3; db = sqlite3.connect('file:../data/app.db?mode=ro', uri=True); print(db.execute('PRAGMA journal_mode').fetchone()); print(db.execute('PRAGMA table_list').fetchall()); db.close()"
```

`-B` önbellek dosyası yazımını kapatır. `-c` kısa Python kodunu çalıştırır. `uri=True` dosya adresindeki seçenekleri etkinleştirir. `mode=ro` yalnızca okumaya izin verir. `execute` SQL çalıştırır, `fetchone` ilk satırı, `fetchall` tüm satırları getirir. `db.close()` bağlantıyı kapatır.

- `PRAGMA journal_mode` sonucunda `wal` gördük. Yazılan değişiklikler önce WAL dosyasına gider. Okuyucular ve bir yazıcı eşzamanlı çalışabilir.
- `PRAGMA table_list` sonucunda `students` ve `attempts` tabloları vardı. SQLite kendi iç tablolarını da listeler.

**Yedekleme** · WAL açıkken en yeni kayıtlar henüz ana dosyaya aktarılmamış olabilir. Çalışan veritabanını yedeklerken SQLite'ın `Connection.backup()` yöntemini kullanmayı planla.

## 4. Yerel geliştirme ile sunucu arasındaki farklar

| Konu | Windows | Docker Compose |
|---|---|---|
| Veritabanı | `../data/app.db` | Container içinde `/app/data/app.db` |
| Ayarlar | Bu testte PowerShell ortam değişkeni | Compose proje kökündeki `.env` dosyasını backend'e aktarır |
| API | `http://127.0.0.1:8000/api/health` | Nginx üzerinden `/api/health` |
| Swagger | `/docs` | Mevcut Nginx yalnızca `/api/` yollarını backend'e iletir |

[Compose](../docker-compose.yml) sunucudaki `./data` klasörünü container içindeki `/app/data` yoluna bağlar. Container yenilendiğinde veriler bu klasörde kalır. [Deploy rehberi](DEPLOY.md) sunucu işlemlerini anlatır. Bu aşamada yalnızca yerel ortam test edildi.

**Sorun giderme** · Zaman aşımında önce sunucuyla aynı bilgisayardan ve aynı ağ ortamından dene. Bizim ilk kısıtlı terminalimiz bağlantı kuramadı. Sunucunun çalıştığı ortamda aynı istekler başarılı oldu.
