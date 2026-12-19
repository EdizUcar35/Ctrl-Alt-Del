# Ctrl Alt Del — İlgi alanlarından öğrenmeye

- **Takım Numarası:** Group 13
- **Takım Üyeleri:** Artun Andaç, Ege Artun, Ediz Uçar
- **Canlı Uygulama URL:** http://group13.gdgoncampusyu.com (HTTPS: https://group13.gdgoncampusyu.com)
- **Sunum / Slayt Linki (varsa):** —

## Test / Demo Hesabı

Giriş gerekmiyor. Açılış ekranında üç sentetik demo öğrencisinden biri (Deniz, Elif, Can) seçilir.

## Problem ve Çözüm

Öğrenciler zorlandıkları bir konuyu herkese aynı şekilde yapılan anlatımla öğrenmekte güçlük çekiyor. Ctrl Alt Del, zorlanılan konuyu öğrencinin güçlü olduğu ve ilgi duyduğu bir alanın kavramlarıyla anlatır (ör. iskelet sistemini kaldıraçlar ya da futbol üzerinden). Ardından kısa bir kontrol sorusuyla anlayıp anlamadığını ölçer; anlamadıysa farklı bir alandan yeni bir analojiyle tekrar dener ve hangi anlatımın işe yaradığını kaydeder. Öğretmen, öğrencileri etiketlemeden sınıf genelinde hangi kavramlarda takılma olduğunu ve hangi anlatımların işe yaradığını görür.

## Agentic Mimari

Model her turda yalnız o aşamada izin verilen araçları çağırır. Sunucu çağrıları doğrular, araçları çalıştırır ve sonuçlarını sonraki model adımına iletir. “Agent adımları” paneli yalnızca tamamlanan işlemleri SSE üzerinden gösterir. Reddedilen taslaklar öğrenciye gösterilmez.

- **Kullanılan LLM Sağlayıcı / Model:** Google Gemini — `gemini-3.5-flash-lite` (OpenAI uyumlu uç nokta). Katman sağlayıcıdan bağımsızdır; model yalnızca `.env` ile seçilir. Organizasyonun Claude Haiku 5.5 anahtarı da test edildi (bkz. Bilinen Kısıtlar). Model seçimi ölçüme dayalıdır: [ADR-0011](docs/adr/0011-model-secimi.md), [ADR-0012](docs/adr/0012-anthropic-haiku-gemini-yedek.md).
- **Agent Araçları (Tools):**
  - `get_profile` — tercihler, ilgi alanları ve son sekiz deneme. Sunucu bu geçmişle alanları sıralar
  - `retrieve_curriculum` — konunun kazanımları, kavramları, kavram yanılgıları ve analoji sınırları (`backend/app/data/curriculum.json`)
  - `generate_check_question` — kavramı yeni bir durumda uygulatan kontrol sorusu
  - `evaluate_answer` — cevabı ölçütle karşılaştırır, kavram yanılgısını tespit eder
  - `update_profile` — denemeyi (analoji alanı, anlatım uzunluğu, doğru/yanlış) kaydeder
- **Çok Adımlı Akış:**
  1. Öğrenci zorlandığı konuyu yazar → agent `get_profile` ve `retrieve_curriculum` ile öğrenciyi ve konuyu tanır.
  2. Agent konuyu öğrencinin ilgi alanından bir analojiyle anlatır, analojinin gerçek bilimden **nerede ayrıldığını** belirtir ve `generate_check_question` ile kontrol sorusu sorar.
  3. Öğrenci cevaplar → `evaluate_answer` değerlendirir, `update_profile` kaydeder. Yanlışsa agent **farklı bir alandan** yeni analoji kurar; doğruysa oturum tamamlanır. Üçüncü yanlışta öğrenci öğretmenine yönlendirilir. Öğretmen paneli bu kayıtlardan sınıf geneli özet üretir.

```
Tarayıcı (React) ──HTTP/HTTPS──> Nginx ──/api/ (SSE)──> FastAPI Agent ──> Araçlar ──> SQLite + müfredat verisi
                                                              │
                                                              └──> LLM (OpenAI uyumlu API)
```

**Temel tasarım kararları:** Tanı veya klinik veri toplanmaz ([ADR-0002](docs/adr/0002-klinik-veri-toplanmaz.md)); öğrenciye "öğrenme stili" etiketi verilmez, uyarlama ölçüme dayanır ve öğrenci bir alana yönlendirilmez ([ADR-0009](docs/adr/0009-yonlendirme-yerine-kesif.md)). Tüm kararlar: [docs/adr](docs/adr/README.md).

## Teknoloji Yığını ve Sunucu Yayını

- **Frontend:** React + Vite (production build, Nginx ile statik sunulur), SSE ile canlı agent adımları
- **Backend:** Python 3.12, FastAPI, httpx (LLM çağrıları), Pydantic şema doğrulama
- **Veritabanı:** SQLite (Docker volume ile kalıcı — [ADR-0005](docs/adr/0005-veritabani-sqlite.md))
- **Deploy Yöntemi:** Docker Compose + Nginx (container içinde), healthcheck ve `restart: unless-stopped`; HTTPS Let's Encrypt; ufw ile yalnızca 22/80/443 açık, backend dışarıya kapalı ([ADR-0006](docs/adr/0006-deploy-docker-compose-nginx.md), [ADR-0010](docs/adr/0010-gizli-bilgi-ve-sunucu-guvenligi.md), [ADR-0013](docs/adr/0013-https-lets-encrypt.md))
- **Kullanılan Hazır Template / Starter / MCP (varsa):** Vite React yapısı temel alındı; HTTPS için certbot (Let's Encrypt) Docker imajı. Geliştirmede Claude Code ve Claude kullanıldı.

## Kurulum ve Çalıştırma (Lokal)

1. `.env.example` dosyasını `.env` olarak kopyalayıp gerekli anahtarları girin (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`).
2. Bağımlılıkları yükleyin ve uygulamayı başlatın:
   - Docker ile: `docker compose up -d --build` → http://localhost
   - Docker olmadan:
     - Backend: `cd backend && pip install -r requirements.txt && DB_PATH=../data/app.db uvicorn app.main:app --reload`
     - Frontend: `cd frontend && npm install && npm run dev` → http://localhost:5173
   - Model bağlantı testi (gerçek model, geçici SQLite): `docker compose exec -T backend python -m app.check_model`

[Agent doğrulaması ve jüri için teknik notlar](docs/12-final.md) · [Backend kurulumu](docs/09-backend-kurulum.md)

Sunucu kurulumu adım adım: [docs/DEPLOY.md](docs/DEPLOY.md)

## Bilinen Kısıtlar (varsa)

- Demo tek bir konu (Destek ve Hareket Sistemi) ve üç sentetik öğrenci profiliyle çalışır; gerçek öğrenci verisi kullanılmaz.
- Bilinçli olarak hiçbir tanı/klinik veri toplanmaz; BEP raporları ve öğretmen değerlendirmeleri yol haritasındadır.
- Organizasyonun Claude Haiku 5.5 anahtarı bağlandı ve çalıştı, ancak Haiku tek adımda birden fazla araç çağırdığı için değerlendirme adımı şema doğrulamasına takıldı; demo bu nedenle Gemini 3.5 Flash-Lite ile yapılır. Geçiş yalnızca `.env` değişikliğidir.
- LLM ücretsiz katmanda çalıştığı için yoğun anlarda gecikme veya geçici "model yanıt veremiyor" mesajı görülebilir; uygulama bu durumda çökmeden kullanıcıyı bilgilendirir.
