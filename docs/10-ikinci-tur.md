# 10 — İkinci turda anlatım ve soru kalitesi

## Ne değişti?

- [Agent](../backend/app/agent.py) değerlendirmeden önce modele önceki soruyu, açıklamayı, analoji sınırını, özel ölçütü ve müfredatın kavram yanılgılarını verir. Yeni derste aynı kavram korunur ve kullanılan ilgi alanları elenir.
- [İçerik kontrolü](../backend/app/quality.py) soru içeren anlatımı, anlatımdan kopyalanmış soruyu, önceki turdaki sorunun tekrarını ve bazı evet/hayır sorularını kayıttan önce reddeder. Büyük harf, noktalama ve boşluklar normalize edilir. Karakter benzerliği eşiği %80'dir. Analoji sınırı için atlanan bir ayrıntıdan söz eden yaygın kalıplar da reddedilir.
- Hatalı taslak öğrenciye gönderilmez. Model, gerekçeyi araç sonucu olarak alır ve mevcut sekiz adım sınırı içinde tekrar dener. Bu işlem yeni öğrenci denemesi sayılmaz.
- Model önceki soru, ölçüt, müfredat olgusu ve kavram yanılgılarını birlikte değerlendirir. “Konu dışı” gibi tek etiketli olumsuz notlar tekrar istenir. Sunucu sözcük eşleşmesiyle puan değiştirmez. Yeniden anlatımda yüksek sözcük örtüşmesi de denetlenir. Bu kontroller bilimsel doğruluğu garanti etmez.

## Oturum kimliği

`session_id` tek kullanımlık soru kimliğidir. İlk istek `null`, ikinci istek A, yanlış cevaptan sonraki üçüncü istek B gönderir. Aynı sorunun `explanation` ve `check_question` olayları aynı değeri taşır. [Frontend hook'u](../frontend/src/useAgentStream.js) her yeni değeri `session.current` içine yazar. Geçerli biçimdeki eski kimlik 404, yanlış biçim 422 döndürür.

## Test

`backend` klasöründe PowerShell üzerinden çalıştır.

```powershell
.\.venv\Scripts\python.exe -B -m unittest discover -s tests -v
```

`-B` Python önbelleğini kapatır. `-m unittest discover` testleri bulur, `-s tests` dizini belirtir ve `-v` sonuçları tek tek gösterir. [Entegrasyon testleri](../backend/tests/test_integration.py) geçici SQLite ile modelin HTTP yanıtlarını taklit eder. [Node testi](../backend/tests/session.mjs) gerçek hook kaynak kodunu yükler. React yardımcılarını ve ağı test ortamında taklit ederek üç ders yanıtını ve bir hata yanıtını yedişer baytlık parçalar halinde işler ve giden isteklerin kimliklerini doğrular.

## Canlı kontrol

1. Elif ile bir ders başlat. İlk soru kimliğini kaydet.
2. “Kaslar kemikleri iter” yanıtını gönder. Geri bildirimde çekmenin ve zıt kasın açıklanmasını kontrol et.
3. Yeni alandaki açıklama gerçek bir benzetme içermeli. Sınır, anlatımla çelişmemeli. Soru yeni bir durumda gerekçe istemeli.
4. Sonraki cevabı gönder. Tarayıcının ağ panelinde son isteğin gövdesindeki kimliğin ikinci sorudan geldiğini doğrula. Gerçek sağlayıcının pedagojik kalitesini ayrıca değerlendir.
