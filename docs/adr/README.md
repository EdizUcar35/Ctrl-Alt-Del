# Architecture Decision Records (ADR)

Her önemli mimari karar burada bir dosya olarak kayıtlıdır: **ne karar verdik, neden, neyi reddettik, bedeli ne.**

ADR her işlem için değil, **her karar** için yazılır. "Nginx'i kurdum" bir karar değil, bir işlemdir (commit mesajına yazılır). "Nginx'i host'a değil container'a koyduk, çünkü…" bir karardır (ADR olur).

| No | Karar | Durum |
|---|---|---|
| [0001](0001-mvp-kapsami.md) | MVP kapsamı: tek dikey kesit (analoji döngüsü) | Kabul |
| [0002](0002-klinik-veri-toplanmaz.md) | Tanı/klinik veri toplanmaz, öğrenci kendini tercihlerle tanımlar | Kabul |
| [0003](0003-llm-saglayici-bagimsizligi.md) | LLM katmanı sağlayıcıdan bağımsız | Kabul |
| [0004](0004-teknoloji-yigini.md) | Teknoloji yığını: FastAPI + React (Vite) | Kabul |
| [0005](0005-veritabani-sqlite.md) | Veritabanı: PostgreSQL yerine SQLite | Kabul |
| [0006](0006-deploy-docker-compose-nginx.md) | Deploy: Docker Compose + container içinde Nginx | Kabul |
| [0007](0007-agent-dongusu.md) | Agent mimarisi: tool-calling döngüsü | Kabul |
| [0008](0008-olcum-kaynagi.md) | Ölçüm kaynağı: yalnızca platform içi etkileşimler | Kabul |
| [0009](0009-yonlendirme-yerine-kesif.md) | Alan yönlendirmesi yerine keşif; stil etiketi yerine ölçüme dayalı uyarlama | Kabul |
| [0010](0010-gizli-bilgi-ve-sunucu-guvenligi.md) | Gizli bilgi yönetimi ve sunucu güvenliği | Kabul |
| [0011](0011-model-secimi.md) | Model seçimi: gemini-3.5-flash-lite (ölçüme dayalı) | Kabul |
| [0012](0012-anthropic-haiku-gemini-yedek.md) | Claude Haiku 5.5 denemesi; demo Gemini ile | Ertelendi |
| [0013](0013-https-lets-encrypt.md) | HTTPS: Let's Encrypt, sunucu tarafı override | Kabul |
| [0014](0014-nginx-ip-basi-istek-siniri.md) | Nginx'te IP başına istek sınırı (/api/chat) | Kabul |
| [0015](0015-yas-profilleri-ve-etiketsiz-erisilebilirlik.md) | Yaş profilleri ve etiketsiz erişilebilirlik | Kabul |

Yeni ADR eklerken [şablonu](template.md) kopyalayın, numarayı bir artırın, bu tabloya ekleyin.
