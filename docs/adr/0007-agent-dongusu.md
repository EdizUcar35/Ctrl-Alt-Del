# ADR-0007: Agent mimarisi — tool-calling döngüsü

- **Durum:** Kabul
- **Tarih:** 2026-12-19
- **Sorumlu:** Kişi A

## Bağlam
Rehber "tek prompt alıp metin döndüren" sistemleri istemiyor; tool-calling, çok adımlı karar veya bellek bekliyor. Analoji yaklaşımının değeri, işe yarayıp yaramadığını ölçüp gerekirse yön değiştirebilmesinde.

## Karar
LLM'e araçlar verilir ve döngü, model "bitti" diyene ya da azami adım sayısına ulaşılana kadar sürer:

| Araç | Ne yapar |
|---|---|
| `get_profile(student_id)` | İlgi alanları, tercihler, daha önce işe yarayan/yaramayan analojiler |
| `retrieve_curriculum(topic)` | Konunun kazanımları ve temel kavramları (küçük, yerel müfredat dosyası) |
| `generate_check_question(topic, concept)` | Anlamayı ölçen kısa soru |
| `evaluate_answer(question, answer)` | Doğru/yanlış + hangi kavramda yanılgı |
| `update_profile(student_id, attempt)` | Denemeyi `attempts` tablosuna yazar |

Akış: profil → müfredat → analojili anlatım (analojinin gerçekten **nerede ayrıldığı** zorunlu olarak belirtilir) → kontrol sorusu → değerlendirme → yanlışsa **farklı bir güçlü alandan** yeni analoji → kayıt.

Korumalar: azami adım sayısı; model tanı koyamaz ya da klinik tavsiye veremez; öğrenci sıkıntı/kriz ifadesi kullanırsa asistan sohbeti sürdürmez, güvenilir yetişkine/rehberliğe yönlendirir.

## Değerlendirilen alternatifler
- **Sabit sıralı prompt zinciri:** daha öngörülebilir ama gerçek karar (yeni analojiye geçme) yok.
- **Agent framework (LangGraph vb.):** öğrenme maliyeti; döngü elle yazıldığında jüriye açıklamak daha kolay.

## Sonuçlar
- **Artılar:** Gerçek, gözlemlenebilir bir karar noktası (yanlış → strateji değiştir). Demoda gösterilebilir.
- **Eksiler:** Model kalitesine bağlı; tool-calling'i zayıf modellerde döngü takılabilir — azami adım sınırı bu yüzden zorunlu.
