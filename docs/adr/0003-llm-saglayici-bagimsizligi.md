# ADR-0003: LLM katmanı sağlayıcıdan bağımsız

- **Durum:** Kabul
- **Tarih:** 2026-12-19

## Bağlam
Hedef mimaride öğrenci verisinin Türkiye'de, yerel sunucularda, yerli bir modelle işlenmesi isteniyor. Hackathon'da ise erişilebilen model sponsorun sağladığı GLM (Z.ai) veya ekibin kendi anahtarı. Demoda kullanılan modeli başka bir model gibi göstermek yanlış beyan olur.

## Karar
- LLM çağrıları tek bir modülden geçer ve **OpenAI uyumlu** bir API'ye yapılır.
- Sağlayıcı yalnızca `.env` ile seçilir: `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`.
- Demoda kullanılan model README'de açıkça yazılır. Demo **yalnızca sentetik öğrenci verisiyle** çalışır.
- Sunumda: "Hedef mimaride yerel sunucuda yerli bir model; demoda sentetik veriyle <model>. Geçiş tek ayar."

## Değerlendirilen alternatifler
- **Kodu doğrudan bir sağlayıcının SDK'sına bağlamak:** sağlayıcı değişirse kod değişir; anahtar sorunu yaşanırsa geçiş zaman alır.

## Sonuçlar
- **Artılar:** Anahtar sorunu olursa dakikalar içinde başka sağlayıcıya geçilir. Yerel model iddiası mimaride gerçekten desteklenir.
- **Eksiler:** Sağlayıcıya özel özellikler (ör. özel tool formatları) kullanılmaz; tool-calling yerel modelde de desteklenmeli.
