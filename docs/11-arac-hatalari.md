# 11 — Araç çağrısı reddedilirse

Araç girdisi reddedildiğinde öğrenciye adım gösterilmez. Model alan ve gerekçe içeren bir düzeltme isteği alır. Loglarda `tool_rejected` satırını ara. İlk reddi bul. En son `agent_step_limit` satırı tek başına sebebi göstermez.

## Sunucuda hızlı teşhis

Proje kökünde, düzeltilmiş sürüm yayına alındıktan sonra bir terminalde çalıştır.

```bash
docker compose logs --tail 100 -f backend
```

`logs` servis kayıtlarını gösterir. `--tail 100` son 100 satırla başlar. `-f` yeni kayıtları izler. Ctrl+C yalnızca izlemeyi bitirir. Tarayıcıda yeni bir ders aç, ardından yanlış yanıtla ikinci turu dene.

| Kayıt | Açıklama |
|---|---|
| `tool_rejected` | `step` model adımı, `tool` araç adı, `field` alan, `reason` ret nedenidir. |
| `string_too_long` | `length` üretilen karakter sayısını, `message` üst sınırı gösterir. |
| `missing`, `extra_forbidden`, `bool_type` | Zorunlu alan yok, fazladan parametre var veya beklenen doğru/yanlış değeri yanlış türde. |
| `not_in_enum` | Kavram veya analoji alanı izin verilenler arasında değil. Büyük/küçük harf ve boşluklar normalize edilir. |
| `invalid_json` | Araç argümanları çözümlenemedi. Mesajda JSON hata konumu bulunur. |
| `quality`, `safety_filter` | Ders kalitesi veya güvenlik kontrolü yeniden üretim istedi. |
| `provider_output_truncated` | Sağlayıcı token sınırında kesti. İstemci bütçe uygunsa bir kez 2048 yerine 4096 token ister. |
| `provider_http_error`, `provider_transport_error` | Sağlayıcı HTTP durum kodu veya ağ hatasının sınıfı. |
| `invalid_tool_calls`, `invalid_tool_identity` | Beklenen araç çağrısı yok, sayısı yanlış, kimlik yok veya araç izinli değil. |
| `agent_step_limit`, `chat_timeout` | Sekiz model adımı veya 150 saniye doldu. Önceki kayıtları incele. |

Pydantic hata nesneleri ham metin içerebilir. Bu nedenle loglar tüm istisna metni yerine sınırlandırılmış hata ayrıntılarını kullanır. Bilinmeyen alan adı `arguments` olarak görünür. Modelin düzeltme isteğine de bu ayrıntılar verilir. Öğrenciye teknik ayrıntı gösterilmez.

## Uzunluk ve anlatım

`text` en fazla 3000, `limit` 800, `concept` 150 karakter olabilir. Bir kavram aynı zamanda müfredat seçeneklerinden birine eşleşmelidir. Cümleler kesilmez. Modelden normalde 60–90, kısa anlatım tercihinde 40–60 kelime istenir. Bu bir hedef, karakter sınırları ise zorunludur.

## Demo provası ve geri dönüş

```bash
docker compose exec -T backend python -m app.check_model
```

`exec -T` çalışan serviste etkileşimli terminal açmadan komut yürütür. `python -m app.check_model` gerçek sağlayıcı ile geçici SQLite üzerinden bir soru üretmeyi dener. API kotası harcar. Başarıdan sonra gerçek ekran üzerinden ikinci tur, soru kimliği ve öğretmen özetini de kontrol et.

Haiku kullanılamıyorsa ekipçe önceden çalıştığı doğrulanan Gemini adresi, model adı ve anahtarı sunucuda birlikte ayarlanır. Anahtarı komut satırına, sohbete veya Git'e yazma. [Kurulum rehberindeki](09-backend-kurulum.md) yeniden oluşturma ve sağlık kontrolünü uygula. Sağlayıcı kendiliğinden değiştirilmez.
