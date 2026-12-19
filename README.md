# Ctrl Alt Del — İlgi alanlarından öğrenmeye

- **Takım Numarası:** Group 13
- **Takım Üyeleri:** Artun Andaç, Ege Artun, Ediz Uçar
- **Canlı Uygulama URL:** http://group13.gdgoncampusyu.com (HTTPS: https://group13.gdgoncampusyu.com)
- **Sunum / Slayt Linki (varsa):** —

## Test / Demo Hesabı

Giriş gerekmiyor. Açılış ekranında dört sentetik demo öğrencisinden biri seçilir:

| Profil | Seviye | İlgi alanları |
|---|---|---|
| Ada | 3. sınıf | hayvanlar, oyun parkı, çizim |
| Elif | 8. sınıf · LGS | futbol, koşu, spor |
| Deniz | 11. sınıf · YKS | fizik, basit makineler, robotik |
| Can | Üniversite 2. sınıf | müzik, gitar, ses kaydı |

Önerilen demo: **Deniz** ile "dirsek nasıl çalışır" sorulur, kontrol sorusuna yanlış cevap verilir (agent farklı bir analojiye geçer), ardından doğru cevap verilir; sonra **Öğretmen paneli** açılır.

## Problem ve Çözüm

Öğrenciler zorlandıkları bir konuyu herkese aynı şekilde yapılan anlatımla öğrenmekte güçlük çekiyor. Ctrl Alt Del, zorlanılan konuyu öğrencinin güçlü olduğu ve ilgi duyduğu bir alanın kavramlarıyla anlatır (ör. iskelet sistemini kaldıraçlar ya da futbol üzerinden). Ardından kısa bir kontrol sorusuyla anlayıp anlamadığını ölçer; anlamadıysa farklı bir alandan yeni bir analojiyle tekrar dener ve hangi anlatımın işe yaradığını kaydeder. Öğretmen, öğrencileri etiketlemeden sınıf genelinde hangi kavramlarda takılma olduğunu ve hangi anlatımların işe yaradığını görür.

## Agentic Mimari

Agent tek bir prompt ile metin döndürmez. Araç çağırır, sonucu ölçer ve yanlış cevapta stratejisini değiştirir. Her adım arayüzdeki "Agent adımları" panelinde canlı (SSE) olarak gösterilir.

- **Kullanılan LLM Sağlayıcı / Model:** Google Gemini — `gemini-3.5-flash-lite` (OpenAI uyumlu uç nokta). Katman sağlayıcıdan bağımsızdır; model yalnızca `.env` ile seçilir. Organizasyonun Claude Haiku 5.5 anahtarı da test edildi (bkz. Bilinen Kısıtlar). Model seçimi ölçüme dayalıdır: [ADR-0011](docs/adr/0011-model-secimi.md), [ADR-0012](docs/adr/0012-anthropic-haiku-gemini-yedek.md).
- **Agent Araçları (Tools):**
  - `get_profile` — ilgi alanları, tercihler, önceki denemeler ve işe yarayan analojiler
  - `retrieve_curriculum` — konunun kazanımları, kavramları, kavram yanılgıları ve analoji sınırları (`backend/app/data/curriculum.json`)
  - `generate_check_question` — kavramı yeni bir durumda uygulatan kontrol sorusu
  - `evaluate_answer` — cevabı ölçütle karşılaştırır, kavram yanılgısını tespit eder
  - `update_profile` — denemeyi (analoji alanı, anlatım uzunluğu, doğru/yanlış) kaydeder
- **Çok Adımlı Akış:**
  1. Öğrenci zorlandığı konuyu yazar → agent `get_profile` ve `retrieve_curriculum` ile öğrenciyi ve konuyu tanır.
  2. Agent konuyu öğrencinin ilgi alanından bir analojiyle anlatır, analojinin gerçek bilimden **nerede ayrıldığını** belirtir ve `generate_check_question` ile kontrol sorusu sorar.
  3. Öğrenci cevaplar → `evaluate_answer` değerlendirir, `update_profile` kaydeder. Yanlışsa agent **farklı bir alandan** yeni analoji kurar; doğruysa oturum tamamlanır. Öğretmen paneli bu kayıtlardan sınıf geneli özet üretir.

```
Tarayıcı (React) ──HTTP/HTTPS──> Nginx ──/api/ (SSE)──> FastAPI Agent ──> Araçlar ──> SQLite + müfredat verisi
                                                              │
                                                              └──> LLM (OpenAI uyumlu API)
```

**Yaşa göre uyarlama:** Agent, öğrencinin sınıfına göre dili ve derinliği değiştirir: 3. sınıfa terimsiz kısa cümleler ve gündelik benzetmeler, LGS/YKS düzeyine kazanım odaklı açıklamalar, üniversiteye biyomekanik terimler. Arayüz de yaş grubuna göre uyarlanır (düğme boyutu, metin dili).

**Erişilebilirlik — etiketsiz, öğrencinin seçimiyle:** "Görünüm ve okuma" panelinde herkese açık tercihler vardır: okunaklı yazı, büyük yazı, sesli okuma (tarayıcının konuşma motoru), adım adım (cümle cümle) gösterim ve sakin görünüm (animasyonsuz, düşük uyarıcı). Arayüzde aydınlık ve karanlık mod bulunur. Üç yanlış denemeden sonra agent öğrenciyi zorlamaz, öğretmene yönlendirir. Hiçbir ayar tanı adıyla anılmaz ("disleksi modu" gibi); ihtiyacı olan öğrenci kendisi seçer, kimse farklı görünmez. Tercihler öğrenci başına tarayıcıda saklanır. Dirsek/kaldıraç konusunda gösterilen animasyonlu şema sabit bir ders görselidir (AI çıktısı değildir, öğretim materyali olarak elle hazırlanmıştır) ve "sakin görünüm" ya da işletim sisteminin hareket azaltma ayarı açıkken durur ([ADR-0015](docs/adr/0015-yas-profilleri-ve-etiketsiz-erisilebilirlik.md)).

**Temel tasarım kararları:** Tanı veya klinik veri toplanmaz ([ADR-0002](docs/adr/0002-klinik-veri-toplanmaz.md)); öğrenciye "öğrenme stili" etiketi verilmez, uyarlama ölçüme dayanır ve öğrenci bir alana yönlendirilmez ([ADR-0009](docs/adr/0009-yonlendirme-yerine-kesif.md)). Tüm kararlar: [docs/adr](docs/adr/README.md).

## Teknoloji Yığını ve Sunucu Yayını

- **Frontend:** React + Vite (production build, Nginx ile statik sunulur), SSE ile canlı agent adımları
- **Backend:** Python 3.12, FastAPI, httpx (LLM çağrıları), Pydantic şema doğrulama
- **Veritabanı:** SQLite (Docker volume ile kalıcı — [ADR-0005](docs/adr/0005-veritabani-sqlite.md))
- **Deploy Yöntemi:** Docker Compose + Nginx (container içinde), healthcheck ve `restart: unless-stopped`; HTTPS Let's Encrypt; ufw ile yalnızca 22/80/443 açık, backend dışarıya kapalı; güvenlik başlıkları, CORS kapalı; `/api/chat` için Nginx'te IP başına istek sınırı, backend'de gövde boyutu / içerik türü / cross-site koruması ([ADR-0006](docs/adr/0006-deploy-docker-compose-nginx.md), [ADR-0010](docs/adr/0010-gizli-bilgi-ve-sunucu-guvenligi.md), [ADR-0013](docs/adr/0013-https-lets-encrypt.md), [ADR-0014](docs/adr/0014-nginx-ip-basi-istek-siniri.md))
- **HTTPS ve istek sınırı nerede:** Bu iki ayar bilinçli olarak repo dışında, yalnızca sunucuda tutulur (ekip dosyalarına dokunmadan, tek komutla geri alınabilir): `docker-compose.override.yml`, `/opt/nginx-ssl.conf`, `/opt/nginx-ratelimit.conf`. HTTP (80) yönlendirme yapılmadan açık bırakılmıştır ([ADR-0013](docs/adr/0013-https-lets-encrypt.md), [ADR-0014](docs/adr/0014-nginx-ip-basi-istek-siniri.md)).
- **Sahte AI yok:** Canlı derlemede mock kapalıdır; mock yalnızca geliştirmede `VITE_USE_MOCK=true` ile açılır ve sunucuda bu değişken tanımlı değildir. Backend, LLM erişimi yoksa ders üretmez; kullanıcıya "model yanıt veremiyor" bilgisi gösterilir.
- **Testler (main `187447e`, çevrimdışı):** 51/51 backend testi (Python 3.12 ve 3.13), 24/24 frontend testi (`cd frontend && npm test`), Ruff temiz; gerçek modelle uçtan uca test `docker compose exec -T backend python -m app.check_model` (üç yanlış senaryosu: `--three-wrong`); canlı sistem kontrolü sunucuda `/opt/kontrol.sh`.
- **Kullanılan Hazır Template / Starter / MCP (varsa):** Vite React yapısı temel alındı; HTTPS için certbot (Let's Encrypt) Docker imajı. Geliştirmede Claude Code, Claude ve ChatGPT kullanıldı; tüm kod ekip tarafından incelendi ve canlıda test edildi.

## Kurulum ve Çalıştırma (Lokal)

1. `.env.example` dosyasını `.env` olarak kopyalayıp gerekli anahtarları girin (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`).
2. Bağımlılıkları yükleyin ve uygulamayı başlatın:
   - Docker ile: `docker compose up -d --build` → http://localhost
   - Docker olmadan:
     - Backend: `cd backend && pip install -r requirements.txt && DB_PATH=../data/app.db uvicorn app.main:app --reload`
     - Frontend: `cd frontend && npm install && npm run dev` → http://localhost:5173
   - Model bağlantı testi (gerçek model, geçici SQLite): `docker compose exec -T backend python -m app.check_model`
   - Frontend testleri: `cd frontend && npm test`

Sunucu kurulumu adım adım: [docs/DEPLOY.md](docs/DEPLOY.md)

## Bilinen Kısıtlar (varsa)

- Demo tek bir konu (Destek ve Hareket Sistemi) ve dört sentetik öğrenci profiliyle çalışır; gerçek öğrenci verisi kullanılmaz. Konu tüm seviyelerde aynıdır, seviyeye göre değişen dil ve derinliktir.
- Kimlik doğrulama yoktur (sentetik demo). Gerçek kullanımda öğrenci, öğretmen ve veli rolleri için kimlik doğrulama ve rol bazlı erişim gerekir (yol haritası).
- Bilinçli olarak hiçbir tanı/klinik veri toplanmaz; BEP raporları ve öğretmen değerlendirmeleri yol haritasındadır.
- Organizasyonun Claude Haiku 5.5 anahtarı bağlandı ve çalıştı, ancak Haiku tek adımda birden fazla araç çağırdığı için değerlendirme adımı şema doğrulamasına takıldı; demo bu nedenle Gemini 3.5 Flash-Lite ile yapılır. Geçiş yalnızca `.env` değişikliğidir.
- Model çıktıları bilimsel doğruluk onayından geçmez: final testte anlatımların hepsi aynı giriş cümlesiyle başladı ve bazı benzetmeler (ör. ilgi alanı kaldıraçla doğal örtüşmeyen profillerde) zayıf kaldı. En tutarlı akış, ilgi alanı konuyla örtüşen Deniz profilindedir.
- Sağlık içerikli soruları ayıran filtre kelime tabanlıdır: final testte zararsız bir biyoloji isteğini ("Kemik için kısa bir tanım yaz") engelledi, bir ilaç sorusunu ise filtre katmanında yakalayamadı (o soru modele gönderilmeden test edildi). Agent tanı koymaz ve ilaç önermez; filtre geliştirme yol haritasındadır.
- Öğretmen panelinde final doğrulama sırasında oluşan sentetik test denemeleri bulunur.
- Sesli okuma tarayıcının Türkçe sesine bağlıdır; bazı tarayıcılarda Türkçe ses yoksa varsayılan sesle okunur.
- LLM ücretsiz katmanda çalıştığı için yoğun anlarda gecikme veya geçici "model yanıt veremiyor" mesajı görülebilir; uygulama bu durumda çökmeden kullanıcıyı bilgilendirir.
