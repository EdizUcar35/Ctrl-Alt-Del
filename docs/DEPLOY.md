# Deploy Rehberi — Sıfırdan Adım Adım (Kişi C)

Bu rehber hiç sunucu kurmamış birinin, uygulamayı `http://group13.gdgoncampusyu.com` adresinde yayına almasını adım adım anlatır. Her komutu **sırayla, kopyala-yapıştır** ile çalıştır. Bir adım hata verirse bir sonrakine geçme; hatayı ekip/Claude ile paylaş.

---

## 0. Önce kavramlar (2 dakika)

| Kavram | Benzetme |
|---|---|
| **Sunucu (VM)** | Kiraladığın, ekranı olmayan bir bilgisayar. İnternette 7/24 açık. |
| **SSH** | O bilgisayarın terminaline kendi bilgisayarından uzaktan bağlanmak. |
| **Docker container** | Uygulamanın ihtiyaç duyduğu her şeyle birlikte paketlendiği bir "kutu". Sunucuya Python/Node kurmana gerek kalmaz; kutu kendi içinde getirir. |
| **Docker Compose** | Birden fazla kutuyu (bizde 2: web + backend) tek komutla birlikte açıp kapatan yönetici. |
| **Nginx** | Kapıdaki görevli. Gelen ziyaretçiyi karşılar: normal sayfa istiyorsa React dosyalarını verir, `/api/` ile başlıyorsa isteği backend'e iletir. |
| **SQLite** | Tek bir dosyadan ibaret veritabanı (`data/app.db`). Kurulum gerektirmez. |

Bizim yapı:

```
Tarayıcı ──> [web: Nginx, port 80] ──/api/──> [backend: FastAPI] ──> data/app.db
```

---

## 1. Sunucuya bağlan ve şifreyi değiştir

Kendi bilgisayarında **PowerShell**'i aç ve yaz:

```
ssh root@group13.gdgoncampusyu.com
```

1. `Are you sure you want to continue connecting (yes/no)?` sorarsa → `yes` yaz, Enter.
2. Şifre sorar → e-postadaki şifreyi **sağ tık ile yapıştır**, Enter. *(Şifre yazarken ekranda hiçbir şey görünmez, bu normal.)*
3. İlk girişte sistem şifre değiştirmeni ister:
   - önce **mevcut** şifre (e-postadaki),
   - sonra **yeni** şifre,
   - sonra yeni şifre **tekrar**.
4. Yeni şifreyi ekip arkadaşlarınla güvenli şekilde paylaş, başka hiçbir yere yazma.

Bağlantı kopabilir; yeniden bağlanmak için yine `ssh root@group13.gdgoncampusyu.com` yaz (artık yeni şifreyle).

Ekranda `root@...:~#` gibi bir satır görüyorsan **sunucudasın**. Bundan sonraki 2–8. adımlar sunucuda yapılır.

---

## 2. Sunucuyu güncelle

```
apt update && apt upgrade -y
```

Birkaç dakika sürebilir. Mor/pembe bir ekran açılıp bir şey sorarsa sadece **Enter**'a bas (varsayılanı kabul eder).

---

## 3. Docker'ı kur

```
curl -fsSL https://get.docker.com | sh
```

Kontrol et:

```
docker --version
docker compose version
```

İkisi de bir sürüm numarası yazdırıyorsa tamam.

> **Önemli:** Sunucuya ayrıca Nginx **kurma**. Nginx bizim container'ımızın içinde çalışıyor. Daha önce `apt install nginx` yaptıysan port 80'i kapar; şu komutla kapat:
> ```
> systemctl disable --now nginx
> ```

---

## 4. Güvenlik duvarını aç

Sadece SSH (22) ve web (80) portları açık kalsın:

```
apt install -y ufw git
ufw allow OpenSSH
ufw allow 80/tcp
ufw --force enable
ufw status
```

`ufw status` çıktısında `22/tcp` (OpenSSH) ve `80/tcp` için `ALLOW` görmelisin.

> ⚠️ `ufw allow OpenSSH` adımını **atlama**; atlarsan sunucudan kilitlenirsin.

---

## 5. Kodu GitHub'a koy (kendi bilgisayarında)

*Bu adım sunucuda değil, kendi bilgisayarında yapılır. Repoyu Kişi A açtıysa ondan linki al.*

1. GitHub'da repoyu oluştur (ör. `ctrl-alt-del`). **Public** seç. (İçinde hiçbir gizli bilgi olmadığı için şimdiden public olması sorun değil; kurallar 19:00'da public olmasını istiyor, sunucudan şifresiz `git clone` yapmamızı da kolaylaştırır.)
2. Repoyu bilgisayarına klonla:
   ```
   cd $env:USERPROFILE\Desktop
   git clone https://github.com/KULLANICI/ctrl-alt-del.git
   ```
3. İskelet zip'ini aç ve içindekileri bu klasöre kopyala (klasörün içinde doğrudan `docker-compose.yml`, `backend`, `frontend` görünmeli).
4. Gönder:
   ```
   cd ctrl-alt-del
   git status
   ```
   **Listede `.env` OLMAMALI.** Varsa durup sor.
   ```
   git add .
   git commit -m "Proje iskeleti: Docker Compose, Nginx, FastAPI, React, ADR'ler"
   git push
   ```

---

## 6. Kodu sunucuya indir (sunucuda)

```
cd /opt
git clone https://github.com/KULLANICI/ctrl-alt-del.git
cd ctrl-alt-del
ls
```

`ls` çıktısında `docker-compose.yml`, `backend`, `frontend`, `nginx` görmelisin.

---

## 7. Gizli ayar dosyasını (.env) oluştur (sunucuda)

```
cp .env.example .env
nano .env
```

`nano` bir metin editörü:
- Ok tuşlarıyla gez, `buraya_anahtar` ve `buraya_model_adi` yazan yerleri sil ve gerçek değerleri yaz (Kişi A hangi sağlayıcı/model kullanılacağını söyler).
- Yapıştırmak için **sağ tık**.
- Kaydet: **Ctrl+O**, sonra **Enter**.
- Çık: **Ctrl+X**.

> LLM henüz bağlanmadıysa bu değerleri şimdilik olduğu gibi bırakabilirsin; iskelet LLM olmadan da açılır.

---

## 8. Uygulamayı başlat 🚀

```
docker compose up -d --build
```

İlk seferde 2–5 dakika sürer (kutuları hazırlıyor). Bittiğinde kontrol et:

```
docker compose ps
```

`backend` ve `web` satırlarında `Up` görmelisin.

```
curl localhost/api/health
```

Şunu görmelisin: `{"status":"ok","db":"ok","students":0}`

Şimdi kendi bilgisayarındaki tarayıcıda aç: **http://group13.gdgoncampusyu.com**
Ekranda *"Ctrl Alt Del — Group 13"* ve *"Backend: ok · Veritabanı: ok"* yazıyorsa **canlıdasınız.** 🎉 Ekibe haber ver.

---

## 9. Gün boyunca: yeni kodu yayına alma

Ekip GitHub'a her yeni kod gönderdiğinde sunucuda şu iki komut:

```
cd /opt/ctrl-alt-del
git pull && docker compose up -d --build
```

Hepsi bu. Veritabanı (`data/app.db`) bu sırada silinmez.

**Kural:** Her önemli özellikten sonra deploy edip canlıda dene. 18:00'da ilk kez canlıda denemek en pahalı hata.

---

## 10. Bir şey bozulursa

| Belirti | Ne yap |
|---|---|
| Ne olduğunu anlamak istiyorum | `docker compose logs -f backend` (çıkmak için **Ctrl+C**). Hata satırlarını ekibe/Claude'a yapıştır. |
| Site hiç açılmıyor | `docker compose ps` → `web` `Up` mı? Değilse `docker compose logs web`. |
| `port is already allocated` / port 80 dolu | `systemctl disable --now nginx` sonra tekrar `docker compose up -d --build` |
| Sayfa açılıyor ama "Backend'e ulaşılamadı" | `docker compose logs backend` — genelde Python hatası (Kişi A'ya ilet). |
| `.env` değiştirdim ama etkisi yok | `docker compose up -d --force-recreate backend` |
| Her şeyi baştan başlatmak istiyorum | `docker compose down && docker compose up -d --build` (veritabanı korunur) |
| Disk doldu | `docker system prune -f` |

**Yedek almak** (önemli demo verisi oluştuktan sonra iyi fikir):
```
cp data/app.db data/yedek-$(date +%H%M).db
```

---

## 11. 18:30 son kontrol listesi

- [ ] `http://group13.gdgoncampusyu.com` başka bir cihazdan (telefon, mobil veri) açılıyor
- [ ] Demo akışı canlıda baştan sona çalışıyor
- [ ] `docker compose ps` → ikisi de `Up`
- [ ] GitHub reposu **public**
- [ ] Repoda `.env` yok (GitHub'da dosya listesine bak)
- [ ] README dolduruldu (test hesabı / "Giriş gerekmiyor" dahil)
- [ ] 19:00'dan sonra sunucuya **dokunma**
