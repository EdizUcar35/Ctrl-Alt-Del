# Frontend (React + Vite + Tailwind)

Öğrencinin konu yazdığı, agent'ın adımlarını canlı izlediği ve öğretmenin sınıf özetini gördüğü arayüz.
Backend'e yalnızca `/api/*` üzerinden bağlanır; Nginx canlıda, Vite lokalde bu istekleri backend'e yönlendirir.

## Çalıştırma
```
npm install
VITE_USE_MOCK=true npm run dev   # backend hazır değilken (sahte veri, sadece geliştirme)
npm run dev                      # gerçek backend ile (localhost:8000)
```
Paket eklersen `package-lock.json`'u da commit'le: Dockerfile `npm ci` kullanıyor.

## Klasör haritası
| Dosya | Ne yapar |
|---|---|
| `src/App.jsx` | Üst menü, öğrenci seçimi, sekme geçişi (router bilinçli olarak yok: 4 ekran) |
| `src/api.js` | Backend'e giden tek kapı. Ekranlar `fetch`'i doğrudan çağırmaz |
| `src/useAgentStream.js` | `/api/chat` SSE akışını okur, olayları sırayla listeler |
| `src/screens/Learn.jsx` | Öğrenme ekranı: anlatım, kontrol sorusu, agent adımları paneli |
| `src/screens/Profile.jsx` | İlgi alanı ve anlatım tercihleri (tanı/etiket yok, ADR-0002) |
| `src/screens/Teacher.jsx` | Sınıf özeti: analoji başarısı, anlatım uzunluğu, zor kavramlar |
| `src/index.css` | Renkler ve font tek yerde |
| `src/mock.js` | Yalnızca geliştirme. **Deploy'dan önce silinecek** |

## API sözleşmesi
| Endpoint | Öncelik |
|---|---|
| `POST /api/chat` | Kritik |
| `GET /api/students`, `GET /api/students/{id}` | Yüksek |
| `GET /api/teacher/summary` | Orta |
| `PATCH /api/students/{id}` | Orta |

`POST /api/chat` gövdesi: `{student_id, session_id, message}`. Yanıt SSE: her olay `data: {json}` + boş satır.
`EventSource` yalnızca GET destekler; cevabı da göndermemiz gerektiği için `fetch` + `ReadableStream` kullanıyoruz.

| `type` | Alanlar | Arayüzde |
|---|---|---|
| `tool_call` | `name` | Agent adımları: "Çalışıyor…" |
| `tool_result` | `name`, `summary` | Aynı adım: "Tamamlandı" + özet |
| `explanation` | `text`, `analogy_domain`, `limit` | Anlatım + "Analoji burada ayrılıyor" kutusu |
| `check_question` | `question` | Kontrol sorusu, input "Cevapla"ya döner |
| `evaluation` | `correct`, `note` | Doğru/yanlış mesajı |
| `handoff` | `text` | Agent denemeleri bitirdi, öğretmene yönlendirir |
| `safety` | `text` | Kriz yönlendirmesi |
| `done`, `error` | | Akış sonu / hata |

Adımlar frontend'de **üretilmez**: yalnızca backend'in gerçekten çağırdığı araçlar listelenir.
`teacher/summary`: `{by_analogy:[{domain,rate,n}], by_length:[{bucket,rate,n}], weak_concepts:[{concept,wrong}]}`.
Deneme sayısı (`n`) hep gösterilir; 5'ten azsa "az veri" uyarısı çıkar.

## Deploy öncesi
- [ ] `src/mock.js` silindi, `MOCK` satırları temizlendi
- [ ] Nginx `/api/` bloğunda `proxy_buffering off;` var (SSE için)
- [ ] `package-lock.json` güncel
- [ ] Telefonda öğrenme ekranı denendi

## Sunumda anlatılacaklar
- **Neden agent?** Sağ paneldeki adımlar gerçek tool çağrıları. Yanlış cevapta yeni analojiye geçilir.
- **Neden etiket yok?** Profilde tanı veya "öğrenme stili" yok; tercih ve ölçüm var (ADR-0002, ADR-0009).
- **Neden bu font?** Lexend okuma kolaylığı için tasarlanmış; sesli okuma tarayıcıdan gelir.
- **Neden router/ağır kütüphane yok?** 8 saatlik kapsam: 4 ekran, sıfır gereksiz bağımlılık.
