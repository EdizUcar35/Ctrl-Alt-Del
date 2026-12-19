# ADR-0012: Claude Haiku 5.5'e geçiş, Gemini yedekte

- **Durum:** Önerildi (son karar 18:30 demo testinden sonra)
- **Tarih:** 2026-12-19
- **Sorumlu:** Kişi C
- **İlgili:** ADR-0003, ADR-0011

## Bağlam
Organizasyon 15:00'te ortak bir Claude API anahtarı paylaştı ve Haiku 5.5 kullanılmasını önerdi. İlk denemelerde anahtar 401 verdi; sebebin anahtarın terminale iki kez yapıştırılması olduğu (uzunluk 212, olması gereken 106) anlaşıldı. Doğru yapıştırıldığında hem Anthropic'in kendi API'si hem OpenAI uyumlu uç nokta çalıştı.

Haiku ile anlatım ve kontrol sorusu kalitesi gözle görülür biçimde arttı (soru kavramı yeni bir durumda uygulatıyor). Ancak Haiku'nun uzun çıktıları araç şemalarındaki uzunluk sınırlarını aşıyor; agent "araç girdisi düzeltiliyor" adımını tekrarlayıp bazı turlarda adım sınırına ulaşıyor ve "Model şu anda yanıt veremiyor" mesajı gösteriyor.

## Karar
- Sunucu `.env`: `LLM_BASE_URL=https://api.anthropic.com/v1/`, `LLM_MODEL=claude-haiku-5-5`. Kod değişikliği gerekmedi (ADR-0003).
- Gemini ayarları `/opt/env-gemini.bak` olarak repo dışında yedekte; geri dönüş tek komut:
  `cp /opt/env-gemini.bak .env && docker compose up -d --force-recreate backend`
- **18:30 karar kuralı:** Üç turluk demo akışını (anlatım → yanlış cevap → yeni analoji → doğru cevap) hatasız tamamlayan model demoda kullanılır. 18:45'ten sonra model değiştirilmez.

## Sonuçlar
- **Artılar:** Daha iyi Türkçe ve daha iyi soru kalitesi; organizasyonun önerdiği model; ücretsiz katmandaki "veri model eğitiminde kullanılabilir" çekincesi ortadan kalkıyor.
- **Eksiler:** Ortak ve sınırlı bütçe; araç şemalarının Haiku'nun çıktı uzunluğuna göre gevşetilmesi gerekiyor.
- **Ders:** Gizli anahtarlar `read -s` ile girildiğinde uzunluk mutlaka kontrol edilmeli (`echo ${#K}`).
