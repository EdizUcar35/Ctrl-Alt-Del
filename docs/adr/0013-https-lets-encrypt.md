# ADR-0013: HTTPS — Let's Encrypt, sunucu tarafı override ile

- **Durum:** Kabul
- **Tarih:** 2026-12-19
- **Sorumlu:** Kişi C
- **İlgili:** ADR-0006, ADR-0010

## Bağlam
Kurallar HTTP'yi yeterli sayıyor, ancak güvenlik bonus puan getirebiliyor. Kontroller: `group13.gdgoncampusyu.com` DNS'te doğrudan sunucuya (`5.222.107.121`) çözülüyor, arada proxy yok; 443 portu dışarıdan erişilebilir. Saat 17:45'te ekip arkadaşları hâlâ `docker-compose.yml` ve `nginx/default.conf` dosyalarına dokunuyor olabilirdi; bu dosyaları değiştirmek çakışma riski taşıyordu.

## Karar
- Let's Encrypt sertifikası `certbot` Docker imajı ile **webroot** yöntemiyle alındı (site kapatılmadan). Sertifika: `/opt/letsencrypt`, geçerlilik 2027-03-19.
- HTTPS ayarları **Git'in takip etmediği** sunucu dosyalarında:
  - `/opt/Ctrl-Alt-Del/docker-compose.override.yml` — 443 portu, sertifika ve doğrulama klasörü bağlantıları
  - `/opt/nginx-ssl.conf` — 443 sunucu bloğu (`/api/` ayarları `nginx/default.conf` ile aynı: stream için `proxy_buffering off`)
- Docker Compose override dosyasını otomatik okuduğu için `/opt/deploy.sh` değişmeden çalışıyor.
- HTTP (80) **açık bırakıldı**, yönlendirme yapılmadı: teslim formundaki `http://` adresi çalışmaya devam ediyor.
- Yeni ayar canlıya alınmadan önce ayrı bir geçici Nginx container'ında `nginx -t` ile test edildi.

## Değerlendirilen alternatifler
- **Repo içindeki Nginx/Compose dosyalarını değiştirmek:** ekip arkadaşlarının değişiklikleriyle çakışma riski; bir hata tüm siteyi düşürebilirdi.
- **Caddy'ye geçmek (otomatik HTTPS):** web katmanını baştan kurmak demek; son saatte gereksiz risk.

## Sonuçlar
- **Artılar:** Site kesintisiz HTTPS'e geçti, ekip dosyalarına dokunulmadı, geri dönüş tek komut:
  `cd /opt/Ctrl-Alt-Del && rm docker-compose.override.yml && docker compose up -d`
- **Eksiler:** `nginx/default.conf` içindeki `/api/` bloğu değişirse aynı değişiklik `/opt/nginx-ssl.conf` dosyasına da elle yapılmalı. Otomatik yenileme kurulmadı (sertifika 3 ay geçerli, etkinlik için yeterli).
