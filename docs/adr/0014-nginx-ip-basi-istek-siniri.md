# ADR-0014: Nginx'te IP başına istek sınırı

- **Durum:** Kabul
- **Tarih:** 2026-12-19
- **Sorumlu:** Kişi C
- **İlgili:** ADR-0010, ADR-0013

## Bağlam
`/api/chat` herkese açık ve her istek gerçek bir LLM çağrısı yapıyor; kötüye kullanım hem kotayı hem demoyu riske atar. Backend'deki `RequestLimits` (A) gövde boyutu (16 KB), içerik türü (yalnızca JSON) ve cross-site isteklere karşı koruma sağlıyor ve dakikada 60 POST/PATCH sınırı uyguluyor. Ancak sayaç `scope["client"]` adresine göre tutuluyor; tüm trafik Nginx container'ından geldiği için bu sınır **kullanıcı başına değil, site geneli** çalışıyor. Tek bir kişi dakikada 60 istekle siteyi herkes için kilitleyebilir. `X-Forwarded-For` başlığına güvenmemek doğru bir karar (istemci tarafından değiştirilebilir); gerçek istemci IP'sini güvenilir biçimde bilen tek katman Nginx.

## Karar
- Nginx'te yalnızca `/api/chat` için **IP başına dakikada 20 istek, 10 isteklik tampon** (`limit_req`, `nodelay`), aşımda `429`.
- Ayar Git dışında, sunucuda: `/opt/nginx-ratelimit.conf` → `conf.d/00-ratelimit.conf` (override dosyasıyla bağlı). Statik sayfalar ve diğer API uç noktaları etkilenmez.
- Backend'in site geneli 60/dk sınırı yedek koruma olarak kalır.

## Doğrulama
- Canlıya almadan önce geçici container'da `nginx -t` başarılı.
- Canlıda 14 ardışık istek: 11 × `415` (backend'e ulaştı, LLM çağrılmadan reddedildi), 3 × `429` (Nginx sınırı). Site normal çalışmaya devam etti.

## Sonuçlar
- **Artılar:** Kötüye kullanan istemci yalnızca kendini engeller; kota korunur; uygulama kodu ve ekip dosyaları değişmedi.
- **Eksiler:** Aynı NAT arkasındaki kullanıcılar (ör. jüri aynı Wi-Fi'de) aynı IP'yi paylaşır; 20/dk + 10 tampon demo kullanımı için yeterli geniştir.
- **Geri dönüş:** `sed -i '/nginx-ratelimit/d' docker-compose.override.yml && docker compose up -d`
