# ADR-0011: Model seçimi — gemini-3.5-flash-lite

- **Durum:** Kabul
- **Tarih:** 2026-12-19
- **Sorumlu:** Kişi C

## Bağlam
Sponsorun sağladığı GLM anahtarı "insufficient balance" hatası verdiği için ADR-0003 kapsamında Google Gemini API'ye (OpenAI uyumlu uç nokta) geçildi. Agent döngüsü tek bir öğrenci isteğinde LLM'i birden fazla kez çağırıyor (araç çağrıları + anlatım + soru), bu yüzden tek çağrı süresi doğrudan kullanıcının bekleme süresini katlıyor.

Sunucudan yapılan ölçüm (aynı tool-calling isteği, 19.12.2026 14:15):

| Model | Süre | Tool-calling |
|---|---|---|
| gemini-3.5-flash | 7.0 sn | Evet |
| gemini-3.6-flash | 9.3 sn | Evet |
| gemini-3.7-flash | 29.7 sn | Evet |
| gemini-3.8-flash | zaman aşımı / 503 yoğunluk | — |
| gemini-3.5-flash-lite | 0.7 sn | Evet |
| gemini-3.1-flash-lite | 0.8 sn | Evet |
| gemini-2.5-flash | 404 (yeni kullanıcılara kapalı) | — |

## Karar
`LLM_MODEL=gemini-3.5-flash-lite`. LLM istemcisi `max_retries=3` ve `timeout=60` ile çalışır; hata durumunda kullanıcıya anlaşılır bir "model yoğun" mesajı gösterilir.

Yedek: `gemini-3.1-flash-lite`. Analoji kalitesi yetersiz kalırsa yalnızca anlatım üretme adımı `gemini-3.5-flash` ile yapılabilir.

## Değerlendirilen alternatifler
- **gemini-3.5-flash:** daha güçlü ama çok adımlı döngüde toplam bekleme 20–30 sn'ye çıkar; canlı demo için uygun değil.
- **En yeni modeller (3.7/3.8):** yoğunluk nedeniyle yavaş veya erişilemez.
- **`gemini-flash-latest` takma adı:** arka planda model değişebilir; demo öngörülemez olur. Sabit sürüm tercih edildi.

## Sonuçlar
- **Artılar:** Saniyeler içinde cevap, tool-calling destekli, ücretsiz katmanda çalışıyor.
- **Eksiler:** Lite model karmaşık akıl yürütmede daha zayıf olabilir. Ücretsiz katmanda Google verileri model geliştirmede kullanabilir — demo yalnızca sentetik veri kullandığı için kabul edilebilir (ADR-0002, ADR-0003).
- **Değişim:** Model yalnızca `.env` ile değişir; kod değişmez.
