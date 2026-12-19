# ADR-0004: Teknoloji yığını — FastAPI + React (Vite)

- **Durum:** Kabul
- **Tarih:** 2026-12-19

## Bağlam
3 kişilik ekip, ~6 saat. Agent döngüsü ve LLM kütüphaneleri en olgun haliyle Python'da. Arayüzde öğrenci ekranı ve öğretmen paneli var.

## Karar
- **Backend:** Python 3.12 + FastAPI. Tüm uç noktalar `/api/` altında.
- **Frontend:** React + Vite. Derlenmiş statik dosyalar olarak sunulur; sunucuda Node çalışmaz.

## Değerlendirilen alternatifler
- **Next.js (tek dil, full-stack):** agent/LLM tarafında Python ekosistemi kadar rahat değil; SSR bu proje için gereksiz.
- **Streamlit:** çok hızlı ama arayüz/UX puanı için sınırlı; öğretmen ve öğrenci ekranlarını ayırmak zor.

## Sonuçlar
- **Artılar:** Backend ve frontend bağımsız geliştirilir (Kişi A ve B paralel çalışır). FastAPI otomatik API dokümanı verir (`/docs`).
- **Eksiler:** İki dil, iki build süreci.
