# ADR-0015: Yaş profilleri ve etiketsiz erişilebilirlik

- **Durum:** Kabul
- **Tarih:** 2026-12-19
- **İlgili:** ADR-0002, ADR-0009

## Bağlam
Ürün okul öncesinden üniversiteye uzanan bir vizyona sahip; demo yalnızca 11. sınıf profilleri içeriyordu. Ekip, farklı öğrenme ihtiyaçları olan öğrencilerin (okuma güçlüğü, kısa dikkat süresi, duyusal hassasiyet, kaygı) platformu rahat kullanabilmesini istiyordu. "DEHB modu", "disleksi modu" gibi tanıya dayalı modlar ise ADR-0002 (tanı verisi toplanmaz) ve ADR-0009 (öğrenci etiketlenmez) ile çelişir ve damgalamaya yol açar.

## Karar
- **Dört yaş profili:** 3. sınıf, 8. sınıf (LGS), 11. sınıf (YKS), üniversite 2. sınıf. Profillerdeki "kendini tanımlama" metinleri tanı değil ihtiyaç tarif eder.
- **Yaşa göre dil:** Agent prompt'ları öğrencinin sınıfına göre dil, terim düzeyi ve soru türünü değiştirir; arayüz yaş grubuna göre düğme boyutu ve metin dilini uyarlar.
- **Evrensel tasarım:** Erişilebilirlik ayarları tanıyla değil **ne yaptıklarıyla** adlandırılır ve herkese açıktır: okunaklı yazı, büyük yazı, sesli okuma, adım adım gösterim, sakin görünüm. Öğrenci kendisi seçer; ayarlar öğrenci başına tarayıcıda saklanır, backend'e tanı ya da ihtiyaç bilgisi gitmez.
- **Fazla uyarıcı yok:** Dikkat desteği hızlı/yoğun görsellerle değil, kısa parça + ilerleme göstergesi + etkileşimle sağlanır. Animasyon tek bir sabit ders görseliyle (kaldıraç şeması) sınırlıdır ve hareket azaltma tercihine uyar.
- **Kaygıyı artırmayan geri bildirim:** Kırmızı çarpı, puan, süre sayacı yok; yanlış cevap "Henüz değil" ve ipucuyla karşılanır; adım göstergesi her ekranda aynı yerde (öngörülebilir düzen).

## Değerlendirilen alternatifler
- **Tanıya göre modlar:** Özel nitelikli veri gerektirir, öğrenciyi sınıf içinde işaretler; reddedildi.
- **İhtiyaca göre otomatik video/animasyon üretimi:** Süre ve doğruluk riski; ayrıca fazla uyarıcı içerik dikkat güçlüğünü artırabilir. Yol haritasında.

## Sonuçlar
- **Artılar:** Kapsayıcı, damgalamayan, KVKK açısından temiz; backend şeması değişmeden eklendi.
- **Eksiler:** Ayarlar cihaz/tarayıcı başına saklanır (hesap yok); sesli okuma kalitesi tarayıcının Türkçe sesine bağlıdır.
