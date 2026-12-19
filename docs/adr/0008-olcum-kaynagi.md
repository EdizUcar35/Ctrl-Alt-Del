# ADR-0008: Ölçüm kaynağı — yalnızca platform içi etkileşimler

- **Durum:** Kabul
- **Tarih:** 2026-12-19

## Bağlam
İlk tasarım öğrencinin derslerde ne kadar aktif/pasif olduğunu ölçmek istiyordu. Sınıf içi ölçüm için kamera/göz takibi etik değil; öğretmenin her öğrenci için form doldurması gerçekçi değil; demoda bu veriyi elle girmek kurallardaki "hardcoded" yasağına takılır.

## Karar
MVP'de ölçüm yalnızca platform içinde üretilen veriden yapılır:
- hangi analoji alanıyla kontrol sorusu doğru çözüldü,
- kaçıncı denemede,
- anlatım uzunluğu ile başarı ilişkisi.

Öğretmenin dönem sonu değerlendirmeleri ve BEP raporları **yol haritasında** gelecekteki girdi olarak yer alır; MVP'de entegre edilmez (özel nitelikli veri içerebilir, ADR-0002).

## Sonuçlar
- **Artılar:** Gerçek, otomatik, öğretmene yük getirmeyen veri. Demoda canlı üretilir.
- **Eksiler:** Sınıf içi davranış hakkında bilgi yok — bu bilinçli bir sınır.
