# ADR-0001: MVP kapsamı — tek dikey kesit

- **Durum:** Kabul
- **Tarih:** 2026-12-19

## Bağlam
Ürün vizyonu okul öncesinden yükseköğretime 16 yıllık bir öğrenci profili, uzman rolleri (hekim, psikolog, rehber, öğretmen) ve rol bazlı erişim içeriyor. Hackathon'da geliştirme süresi ~6 saat; puanın %40'ı (fonksiyonellik 25 + altyapı 15) uygulamanın canlıda uçtan uca çalışmasına bağlı. Rehber "dar ve somut bir problemi uçtan uca temiz çözen" ürün istiyor.

## Karar
Demoda tek bir akış uçtan uca çalışacak: **öğrenci zorlandığı konuyu yazar → agent konuyu öğrencinin güçlü olduğu alan üzerinden analojiyle anlatır → kontrol sorusu sorar → yanlışsa başka bir analojiyle tekrar dener → işe yarayanı profile kaydeder.** Buna sınıf geneli özet gösteren basit bir öğretmen paneli eşlik eder.

Tek konu: iskelet sistemi (basit makineler / kaldıraçlar analojisi). 2–3 sentetik öğrenci profili.

16 yıllık vizyon, uzman rolleri ve RBAC sunumda "yol haritası" olarak anlatılır, kodlanmaz.

## Değerlendirilen alternatifler
- **Tüm vizyonu kodlamak:** süreye sığmaz, yarım kalan RBAC/klinik katman fonksiyonellik puanını düşürür.
- **Sadece sohbet botu:** "neden agent?" sorusuna cevap veremez, rehber açıkça bunu istemiyor.

## Sonuçlar
- **Artılar:** Çalışan, gösterilebilir, agentic bir akış. Jüri sorusuna net cevap.
- **Eksiler:** Vizyonun büyük kısmı demoda görünmez; sunumda iyi anlatılmalı.
