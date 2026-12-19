# ADR-0010: Gizli bilgi yönetimi ve sunucu güvenliği

- **Durum:** Kabul
- **Tarih:** 2026-12-19
- **Sorumlu:** Kişi C

## Bağlam
Kurallar: hiçbir API anahtarı, token veya şifre GitHub'a gitmemeli; repo 19:00'da public olacak. Altyapı puanı temel güvenliğe bakıyor.

## Karar
- Gizli bilgiler yalnızca `.env` dosyasında; `.env` `.gitignore` içinde. Repoda sadece değersiz örnek değerli `.env.example` bulunur.
- Sunucuda `.env` elle oluşturulur, git ile taşınmaz.
- Root şifresi ilk girişte değiştirilir; yeni şifre yalnızca ekip içinde paylaşılır.
- Güvenlik duvarı (ufw): yalnızca **22 (SSH)** ve **80 (HTTP)** açık.
- Backend portu dışarıya açılmaz; tüm trafik Nginx üzerinden.
- Nginx sürüm bilgisini gizler ve temel güvenlik başlıklarını ekler.
- Commit'ten önce `git status` ile `.env` dosyasının listede olmadığı kontrol edilir.

## Sonuçlar
- **Artılar:** Anahtar sızıntısı riski düşük, saldırı yüzeyi küçük.
- **Eksiler:** HTTPS yok (kurallar gereği gerekli değil); SSH şifre ile açık (anahtar tabanlı girişe geçmek bonus olabilir).
- **Kaza olursa:** Bir anahtar yanlışlıkla commit'lenirse silmek yetmez (git geçmişinde kalır) — anahtar hemen iptal edilip yenisi alınır.
