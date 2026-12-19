import { useEffect, useState } from 'react'
import { api } from '../api.js'

export default function Teacher() {
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    let current = true
    setError(null); setD(null)
    api.teacherSummary().then(data => {
      if (!data || !Array.isArray(data.by_analogy) || !Array.isArray(data.by_length) || !Array.isArray(data.weak_concepts)) throw new Error('Özet veri biçimi geçersiz.')
      if (current) setD(data)
    }).catch(e => { if (current) setError(e.message) })
    return () => { current = false }
  }, [reload])
  const empty = d && !d.by_analogy.length && !d.by_length.length && !d.weak_concepts.length
  return (
    <section className="teacher-screen" aria-labelledby="teacher-title">
      <div className="screen-heading"><div><p className="eyebrow">Öğretmen paneli</p><h2 id="teacher-title">Sınıf özeti</h2><p className="muted">Anlatımları ve sınıf genelindeki öğrenme denemelerini karşılaştır.</p></div><button className="secondary-button" onClick={() => setReload(n => n + 1)} disabled={!d && !error}>Yenile</button></div>
      {error && <p role="alert" className="notice notice-error">Özet yüklenemedi: {error}</p>}
      {!d && !error && <p role="status" className="panel">Özet yükleniyor…</p>}
      {d && <>
        {empty && <div className="notice"><strong>Henüz deneme yok.</strong><p>Bir öğrenci kontrol sorusunu yanıtladığında ölçümler burada görünecek.</p></div>}
        <div className="metrics-grid">
          <Bars title="Hangi analoji alanı işe yarıyor?" rows={d.by_analogy} label="domain" />
          <Bars title="Anlatım uzunluğu ve başarı" rows={d.by_length} label="bucket" />
        </div>
        <article className="panel"><h3>En çok takılınan kavramlar</h3><p className="muted text-sm mb-4">Kavram başına yanlış cevap sayısı.</p>{d.weak_concepts.length ? <ul className="concept-list">{d.weak_concepts.map(c => <li key={c.concept}><span>{c.concept}</span><strong>{c.wrong} yanlış</strong></li>)}</ul> : <p className="empty-state">Henüz yanlış cevap kaydı yok.</p>}</article>
        <div className="notice"><strong>Veriyi bağlamıyla değerlendir.</strong><p>Bu oranlar deneme sonuçlarının özetidir; nedensellik veya kalıcı öğrenci yeteneği göstermez. 5 denemeden az olan grupları dikkatle yorumla.</p></div>
      </>}
    </section>
  )
}
function Bars({ title, rows, label }) {
  return <article className="panel"><h3>{title}</h3><p className="muted text-sm mb-4">Doğru cevap oranı · Deneme sayısı</p>
    {rows.length === 0 ? <p className="empty-state">Henüz veri yok.</p> : <div className="bar-list">{rows.map(r => {
      const valid = Number.isFinite(r.rate) && r.rate >= 0 && r.rate <= 1 && Number.isInteger(r.n) && r.n >= 0
      const percent = valid ? Math.round(r.rate * 100) : null
      return <div key={r[label]} className="bar-row"><div className="bar-label"><span>{r[label]}</span><span>{valid ? `%${percent} (${r.n} deneme)` : 'Veri geçersiz'} {valid && r.n < 5 && <b className="small-sample">az veri</b>}</span></div>{valid && <div className="bar-track" aria-hidden="true"><div className="bar-fill" style={{ width: `${r.rate * 100}%` }} /></div>}</div>
    })}</div>}
  </article>
}
