# ADR-0006: Deploy — Docker Compose + container içinde Nginx

- **Durum:** Kabul
- **Tarih:** 2026-12-19

## Bağlam
Her takıma bir VM ve `group13.gdgoncampusyu.com` verildi. HTTP yeterli. Altyapı puanı (15) canlı kararlılığa ve temel güvenliğe bakıyor. Gün içinde onlarca kez yeniden deploy edilecek.

## Karar
- İki container, tek `docker-compose.yml`:
  - **web:** React'in derlenmiş dosyalarını sunan Nginx. Dışarı açık tek port: **80**.
  - **backend:** FastAPI. Sadece iç ağda (`8000`), dışarıdan doğrudan erişilemez.
- Nginx `/api/` isteklerini backend'e yönlendirir; diğer her şey React'tir.
- Her iki container `restart: unless-stopped`: çökerse veya sunucu yeniden başlarsa kendiliğinden açılır.
- Deploy komutu her zaman aynıdır: `git pull && docker compose up -d --build`.
- Sunucuya ayrıca Nginx **kurulmaz** (port 80 çakışır).

## Değerlendirilen alternatifler
- **PM2/systemd ile doğrudan sunucuda çalıştırmak:** Python/Node sürümlerini sunucuya kurmak gerekir; "bende çalışıyordu" sorunları.
- **Host'ta Nginx + container'da backend:** iki yerde ayar tutulur, yeni başlayan için daha karışık.

## Sonuçlar
- **Artılar:** Tek komutla deploy, tekrarlanabilir kurulum, backend dışarıya kapalı, otomatik yeniden başlama.
- **Eksiler:** Container'lar root kullanıcısıyla çalışıyor (volume izin sorunlarından kaçınmak için). HTTPS yok (kurallar gereği gerekli değil).
