# 08 — Öğrenci, ders ve öğretmen API'leri

Bu sürüm [frontend sözleşmesini](../frontend/README.md) uygular. Önce [kurulum](09-backend-kurulum.md) ile backend'i aç. [Swagger](http://127.0.0.1:8000/docs) üzerinden rotaları inceleyebilirsin. Akışı görmek için aşağıdaki PowerShell örneğini veya gerçek React ekranını kullan.

## Kodda nereden başlamalı?

1. [main.py](../backend/app/main.py) uygulama açılışında veritabanını hazırlar, boşsa dört sentetik öğrenci (Deniz 11, Elif 8, Can 14, Ada 3) ekler ve ortak HTTP istemcisini açar.
2. [db.py](../backend/app/db.py) önceki tabloları korur. Eksik olan `attempts.concept` sütununu ekler ve aktif sorular için `questions` tablosunu oluşturur. Bağlantı başına yabancı anahtarlar açıktır. WAL, başlangıçta ayarlanır.
3. [repository.py](../backend/app/repository.py) tüm değişken SQL değerlerini parametre olarak bağlar. Öğrenci profilleri [seed_students.json](../backend/app/data/seed_students.json) dosyasından gelir. `sesli_okuma` arayüze `sesli_okunsun` olarak döner. Kullanıcı ayarları yeniden başlatmada üzerine yazılmaz.
4. [schemas.py](../backend/app/schemas.py) sınırları ve izin verilen alanları tanımlar. [routes.py](../backend/app/routes.py) HTTP isteklerini alır. [limits.py](../backend/app/limits.py) POST ve PATCH gövdelerini 16 KiB ile sınırlar.
5. [agent.py](../backend/app/agent.py) her adımda sunulacak araçları seçer. [llm.py](../backend/app/llm.py) OpenAI uyumlu hizmetle iletişim kurar.

## API

| İstek | Davranış |
|---|---|
| GET `/api/health` | `status` ve `db` döner. Üç tabloyu kontrol eder. Model anahtarını test etmez. |
| GET `/api/students` | Demo profilleri. İsim, sınıf, ilgi ve tercih alanları döner. |
| GET `/api/students/{id}` | Tek bir demo profili. Olmayan öğrenci 404 döner. |
| PATCH `/api/students/{id}` | Yalnızca `interests` ve `preferences` alanlarını kabul eder. Gönderilmeyen tercihler korunur. |
| POST `/api/chat` | İlk istekte konu, sonraki istekte cevap gönderilir. SSE olayları döner. |
| GET `/api/teacher/summary` | Sınıfın toplu ölçümleri, öğrenci kimliği içermez. |
| GET `/api/students/{id}/history` | En son 50 ölçüm. Varsayılan kapalı. Ayrı sunucu anahtarı ister. |

Profil güncelleme gövdesi örneği

```json
{"interests":["fizik","robotik"],"preferences":{"kisa_parcalar":true,"ornekle_basla":true}}
```

En çok sekiz ilgi alanı kabul edilir. Serbest sağlık bilgisi veya tanı alanı yoktur. Üçüncü tercih `sesli_okunsun` tarayıcının sesli okuma seçeneğidir.

## Bir turun yaşamı

PowerShell'de iki ayrı istek için örnek. Bu işlemler ayarlı sağlayıcının kotasını kullanır. İkinci istek ölçüm kaydeder.

```powershell
$url = 'http://127.0.0.1:8000/api/chat'
$payload = @{student_id=1; session_id=$null; message='Dirsek nasıl çalışır?'} | ConvertTo-Json
$response = Invoke-WebRequest -Uri $url -Method Post -ContentType 'application/json; charset=utf-8' -Body $payload
$response.Content
```

`@{...}` alanları bir arada tutar. `$null` ilk turun henüz bir soruya bağlı olmadığını belirtir. `|` soldaki değeri sağdaki komuta verir. `ConvertTo-Json` alanları JSON metnine çevirir. `Invoke-WebRequest` belirtilen adrese POST gönderir. `-ContentType` UTF-8 JSON biçimini, `-Body` gövdeyi seçer. PowerShell örneği yanıt tamamlandığında tüm olayları gösterir. React onları sırayla çizer.

İlk başarılı `check_question` olayındaki `session_id` değerini al. Cevabı aşağıdaki metinlerin yerine gir.

```powershell
$payload = @{student_id=1; session_id='sorudaki-kimlik'; message='öğrencinin cevabı'} | ConvertTo-Json
(Invoke-WebRequest -Uri $url -Method Post -ContentType 'application/json; charset=utf-8' -Body $payload).Content
```

- Her olay `data: ` ile başlar ve iki satır sonu ile biter. `tool_call` ve `tool_result` gerçek çağrıları gösterir.
- İlk turda model `get_profile` ve `retrieve_curriculum` ile bağlamı alır. Yalnızca ikisi de geldikten sonra `generate_check_question` kullanılabilir. Model anlatımı, sınırı, soruyu ve gizli değerlendirme ölçütünü oluşturur. Sunucu kavram ile analoji alanını kontrol eder.
- İkinci turda `evaluate_answer` soru ve ölçüte göre not üretir. `update_profile` sunucudaki öğrenci ve soru üzerinden tek işlemde soruyu tüketir ve denemeyi kaydeder. Aynı kimliğin ikinci kez kullanılması yeni puan üretmez.
- Yanlışta kavram sabit kalır, önceki alanlar seçeneklerden çıkarılır. Yeni sorunun **yeni kimliğini** kullan. Doğruda veya üçüncü yanlışta tur biter. React'ta yeni ders için **Yeni konu** düğmesine bas.
- Aktif kimlik 24 saat geçerlidir. Süresi geçmiş kayıtlar başlangıçta veya yeni soru kaydında temizlenir. Sorunun ölçütü istemciye gönderilmez. Öğrencinin ham mesajı ve cevabı deneme tablosuna yazılmaz.
- Belirli riskli ifadelerde model çağrısı yerine `safety` gelir. Teknik sorunlarda `error`, üçüncü yanlışta `handoff` gelir. Başarısız araçlar için adım yayımlanmaz. `done` akışı bitirir.

## Jüride nasıl gösterebilirim?

1. Deniz'in profiliyle dirsek ve kaldıraç ilişkisini sor. Profil ve müfredat araçlarının çalışmasını izle.
2. Bir yanlış cevap ver. Aynı kavramın farklı bir alandan anlatıldığını ve analojinin sınırını göster.
3. Yeni soruyu doğru yanıtla. Öğretmen panelindeki ölçümlerin değiştiğini göster.
4. Yeni bir ders başlat. Modele yalnızca seçili öğrencinin en yeni sekiz denemesi, son kayıt önce gelecek şekilde iletilir. İstemde yeni sonuçlara öncelik vermesi istenir.

Başarı oranı, aynı gruptaki 0 ve 1 değerlerinin ortalamasıdır. Panelde 0,5 değeri %50 olarak görünür. Uzunluk yalnızca anlatım metninin kelime sayısıdır. 79 kelime kısa, 80 kelime uzun gruptadır. Yanlış sayılarının toplamı kavram bazında gruplandırılır. Bu ölçümler öğrenciye kalıcı bir öğrenme stili atamaz.
