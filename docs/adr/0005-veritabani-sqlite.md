# ADR-0005: Veritabanı — PostgreSQL yerine SQLite

- **Durum:** Kabul
- **Tarih:** 2026-12-19

## Bağlam
Kurallar uygulamanın "veritabanı dahil" canlı sunucuda çalışmasını istiyor. Yük: birkaç jüri üyesi ve demo; aynı anda yazan kullanıcı sayısı çok düşük. Altyapı sorumlusunun sunucu deneyimi yok; her ek servis ek bir hata noktası.

## Karar
**SQLite** kullanılır. Veritabanı tek dosya: sunucuda `./data/app.db`, container içinde `/app/data/app.db`. Dosya Docker volume ile container dışında tutulur, böylece container yeniden kurulsa da veri kaybolmaz. Eşzamanlı okuma/yazma için WAL modu açıktır.

Tablolar: `students` (profil, ilgi alanları, tercihler) ve `attempts` (hangi konu, hangi analoji, anlatım uzunluğu, deneme no, doğru/yanlış).

## Değerlendirilen alternatifler
- **PostgreSQL:** gerçek üründe doğru seçim. Ama ek container, şifre, bağlantı ayarı, sağlık kontrolü gerektirir; bu yükte hiçbir fayda sağlamaz.

## Sonuçlar
- **Artılar:** Kurulum yok, şifre yok, yedeklemek dosya kopyalamak kadar kolay.
- **Eksiler:** Çok sayıda eşzamanlı yazmada kilitlenir; birden fazla backend sunucusuyla ölçeklenmez.
- **İleride:** SQL standart tutulursa PostgreSQL'e geçiş bağlantı katmanını değiştirmek kadardır. Sunumda "üretimde PostgreSQL" denebilir.
