# Proje Adı (TODO)

- **Takım Numarası:** Group 13 — Ctrl Alt Del
- **Takım Üyeleri:** Ediz Uçar, TODO, TODO
- **Canlı Uygulama URL:** http://group13.gdgoncampusyu.com
- **Sunum / Slayt Linki (varsa):** TODO

## Test / Demo Hesabı

TODO — giriş ekranı yoksa: "Giriş gerekmiyor"

## Problem ve Çözüm

Öğrenciler zorlandıkları konularda tek tip anlatımla ilerleyemiyor. Uygulamamız zorlanılan konuyu öğrencinin güçlü olduğu bir alanın kavramlarıyla (ör. iskelet sistemini basit makineler/kaldıraçlar üzerinden) anlatır, anlaşılıp anlaşılmadığını ölçer, anlaşılmadıysa farklı bir analojiyle tekrar dener ve hangi anlatımın işe yaradığını öğrenir. Öğretmen, sınıf genelinde hangi kavramlarda takılma olduğunu ve hangi anlatımların işe yaradığını görür.

## Agentic Mimari

Agent tek bir prompt ile metin döndürmez; araç çağırarak, sonucu ölçerek ve stratejisini değiştirerek çalışan bir döngüdür (bkz. [ADR-0007](docs/adr/0007-agent-dongusu.md)).

- **Kullanılan LLM Sağlayıcı / Model:** TODO (sağlayıcıdan bağımsız, `.env` ile seçilir — [ADR-0003](docs/adr/0003-llm-saglayici-bagimsizligi.md)). Demo yalnızca sentetik öğrenci verisi kullanır.
- **Agent Araçları (Tools):** `get_profile`, `retrieve_curriculum`, `generate_check_question`, `evaluate_answer`, `update_profile`
- **Çok Adımlı Akış:**
  1. Öğrenci zorlandığı konuyu yazar → agent `get_profile` ile ilgi alanlarını ve daha önce işe yarayan analojileri, `retrieve_curriculum` ile konunun kazanımlarını getirir.
  2. Agent konuyu güçlü alan üzerinden kısa parçalarla anlatır, analojinin gerçekten nerede ayrıldığını belirtir, `generate_check_question` ile kontrol sorusu sorar.
  3. `evaluate_answer` cevabı değerlendirir → yanlışsa agent farklı bir güçlü alandan yeni analoji dener; doğruysa `update_profile` ile hangi anlatımın işe yaradığını kaydeder ve sonucu öğrenciye sunar.

```
UI (React) ──> Nginx ──/api/──> FastAPI Agent ──> Tools ──> SQLite / Müfredat verisi
                                      │
                                      └──> LLM (OpenAI uyumlu API)
```

## Teknoloji Yığını ve Sunucu Yayını

- **Frontend:** React + Vite (derlenmiş statik dosyalar, Nginx ile sunulur)
- **Backend:** Python 3.12, FastAPI
- **Veritabanı:** SQLite (Docker volume ile kalıcı — [ADR-0005](docs/adr/0005-veritabani-sqlite.md))
- **Deploy Yöntemi:** Docker Compose + Nginx (container içinde), ufw ile yalnızca 22/80 açık ([ADR-0006](docs/adr/0006-deploy-docker-compose-nginx.md), [ADR-0010](docs/adr/0010-gizli-bilgi-ve-sunucu-guvenligi.md))
- **Kullanılan Hazır Template / Starter / MCP (varsa):** Vite React yapısı temel alındı; kod geliştirmede Claude Code kullanıldı. TODO

Tüm mimari kararlar: [docs/adr](docs/adr/README.md)

## Kurulum ve Çalıştırma (Lokal)

1. `.env.example` dosyasını `.env` olarak kopyalayıp gerekli anahtarları girin.
2. Bağımlılıkları yükleyin ve uygulamayı başlatın:
   - Docker ile: `docker compose up -d --build` → http://localhost
   - Docker olmadan:
     - Backend: `cd backend && pip install -r requirements.txt && DB_PATH=../data/app.db uvicorn app.main:app --reload`
     - Frontend: `cd frontend && npm install && npm run dev` → http://localhost:5173

Sunucu kurulumu: [docs/DEPLOY.md](docs/DEPLOY.md)

## Bilinen Kısıtlar (varsa)

- Demo tek bir konu (iskelet sistemi) ve sentetik öğrenci profilleriyle çalışır.
- Bilinçli olarak hiçbir tanı/klinik veri toplanmaz ([ADR-0002](docs/adr/0002-klinik-veri-toplanmaz.md)).
- HTTPS yok (kurallar gereği HTTP yeterli).
