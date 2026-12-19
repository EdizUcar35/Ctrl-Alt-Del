# ADR-0002: Tanı/klinik veri toplanmaz

- **Durum:** Kabul
- **Tarih:** 2026-12-19

## Bağlam
İlk tasarımda DEHB gibi tanılar, hekim ve psikolog kayıtları sisteme giriyordu. Bu veriler KVKK'da **özel nitelikli kişisel veri**dir; kullanıcılar çocuk. Veriyi bir LLM'e göndermek, özellikle yurt dışındaki bir sağlayıcıya, hukuken ve etik olarak savunulamaz. Jürinin bunu sorması muhtemel.

## Karar
- Sistem **hiçbir tanı, ilaç, terapi veya klinik değerlendirme** saklamaz ve LLM'e göndermez.
- Öğrenci kendini **tercihler** üzerinden tanımlar: "kısa parçalar halinde anlat", "örnekle başla", "sesli okunsun", ilgi alanları.
- Serbest metin alanında öğrenci tanı yazarsa bile arayüz tanı istemez; form tercih odaklıdır.
- Arayüzde hiçbir öğrenciye "özel eğitim", "DEHB modu" gibi etiket gösterilmez.

## Değerlendirilen alternatifler
- **Klinik veriyi ayrı şifreli katmanda tutup "pedagojik parametreye çevirmek":** veri yine sistemde durur, risk ortadan kalkmaz, süreye sığmaz.

## Sonuçlar
- **Artılar:** KVKK riski yok, damgalanma riski düşük, mimari basit. Sunumda "bilinçli olarak dışarıda bıraktık" savunulabilir bir karar.
- **Eksiler:** Klinik bilgiden gelebilecek uyarlamalar kaybedilir; bunun yerine uyarlama ölçümle yapılır (ADR-0009).
- **İleride:** BEP raporları gibi resmi kaynaklarla entegrasyon, açık veli/öğrenci rızası ve ayrı bir hukuki değerlendirme gerektirir.
