# 05 — Windows'ta Python ortamını hazırlama

**Hedef** · FastAPI'yi projenin kendi Python ortamında çalıştırabilmek. Bu adımda web sunucusu başlamaz.

## 1. Doğru klasörü seç

Klonladığın deponun kökünde PowerShell aç. ZIP'ten çıkardığın eski klasörü kullanma.

```powershell
Set-Location .\backend
```

`Set-Location` (kısaca `cd`) terminalin çalışma klasörünü değiştirir. `.` bulunduğun klasörü gösterir. Aşağıdaki tüm komutlar `backend` içinden çalışır.

## 2. Windows hangi Python'u görüyor?

```powershell
py -0p
python --version
Get-Command python -All
```

- `py` Windows Python başlatıcısıdır. `-0p` kayıtlı yorumlayıcıları yollarıyla listeler.
- `python --version` terminalin gerçekten çalıştırdığı Python sürümünü gösterir.
- `Get-Command` PowerShell'in bir komutu nasıl bulduğunu gösterir. `-All` tüm eşleşmeleri getirir.

Bizde başlatıcı `No installed Pythons found!` dedi ama `python --version` çıktısı `Python 3.13.5` oldu. Bu iki komut farklı yöntemlerle Python'u bulur. Bu yüzden kurulumu `python` ile yaptık.

## 3. Projeye özel ortamı kur

İlk kurulumda bir kez çalıştır. Hazır ortamı kullanmak için her seferinde yeniden oluşturman gerekmez.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

| Parça | İşlevi |
|---|---|
| `-m` | Seçtiğin Python ile bir modül çalıştırır. |
| `venv .venv` | `venv` modülü ortamı `.venv` klasöründe oluşturur. |
| `.\.venv\Scripts\python.exe` | Bu projeye ait Python'u doğrudan seçer. Terminalde ayrıca etkinleştirme gerekmez. |
| `pip install` | Paket yöneticisiyle bağımlılıkları kurar. |
| `-r requirements.txt` | Paket listesini [requirements.txt](../backend/requirements.txt) dosyasından okur. |

`fastapi==0.115.6` API katmanını, `uvicorn[standard]==0.34.0` HTTP sunucusunu ve standart eklerini kurar. `==` sürümü sabitler. Dolaylı bağımlılıkların sürümleri farklı kurulumlarda değişebilir. SQLite için Python'un `sqlite3` modülünü kullanıyoruz.

**VS Code için isteğe bağlı ayar** · Ctrl+Shift+P ile komut paletini aç. Python: Select Interpreter seçeneğinden `backend\.venv\Scripts\python.exe` dosyasını seç. Bu işlem editörün paketleri bulmasına yardımcı olur.

## 4. Kurulumu doğrula

```powershell
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -B -c "import fastapi, uvicorn, sqlite3, app.main; print(app.main.app.title)"
```

`pip check` paket gereksinimlerinin karşılanıp karşılanmadığını kontrol eder. `-B` Python'un bytecode önbelleği yazmasını engeller. `-c` tırnak içindeki Python kodunu çalıştırır. `import` modülleri yükler. `print` FastAPI nesnesinin başlığını gösterir.

Bu projede aldığımız sonuçlar

```text
No broken requirements found.
Ctrl Alt Del API
```

İkinci kontrol, uygulamanın içe aktarılabildiğini gösterir. FastAPI başlangıç işlemlerini ve SQLite bağlantısını [Adım 6](06-fastapi-sqlite.md) ile test ediyoruz.

## Sunucuda ne değişiyor?

[Dockerfile](../backend/Dockerfile) Python 3.12 kullanır. Yerelde 3.13.5 ile çalıştık. Docker imajını ayrıca test etmek gerekir. Windows'taki `.venv` Git'e eklenmez. Sunucu imaj oluştururken bağımlılıkları aynı dosyadan kurar.

**Kendini sına** · Neden yalnızca `pip` yazmak yerine sanal ortamdaki Python'u seçtik? Böylece paketin hangi Python ortamına kurulacağını açıkça belirledik.
