import { useEffect, useState } from 'react'
import { api } from '../api.js'

// Sınıf geneli özet: veri attempts tablosundan gelir (ADR-0008), burada sadece çiziyoruz.
export default function Teacher() {
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { api.teacherSummary().then(setD).catch((e) => setError(e.message)) }, [])

  if (error) return <p role="alert" className="text-bad">Özet yüklenemedi: {error}</p>
  if (!d) return <p>Yükleniyor…</p>
  const empty = !d.by_analogy?.length
  return (
    <section className="space-y-8">
      <h2 className="text-2xl font-semibold">Sınıf özeti</h2>
      {empty && <p>Henüz deneme yok. Bir öğrenci konu çalıştığında burada görünür.</p>}
      <Bars title="Hangi analoji alanı işe yarıyor?" rows={d.by_analogy} label="domain" />
      <Bars title="Anlatım uzunluğu ve başarı" rows={d.by_length} label="bucket" />
      <div>
        <h3 className="mb-2 font-medium">En çok takılınan kavramlar</h3>
        <ul className="space-y-1">{d.weak_concepts?.map((c) => <li key={c.concept}>{c.concept}: {c.wrong} yanlış</li>)}</ul>
      </div>
    </section>
  )
}

function Bars({ title, rows = [], label }) {
  return (
    <div>
      <h3 className="mb-2 font-medium">{title}</h3>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r[label]}>
            <div className="flex justify-between text-sm"><span>{r[label]}</span><span>%{Math.round(r.rate * 100)} ({r.n} deneme){r.n < 5 && <b className="ml-1 text-signal">az veri</b>}</span></div>
            <div className="h-3 rounded bg-black/10"><div className="h-3 rounded bg-brand" style={{ width: `${r.rate * 100}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  )
}
