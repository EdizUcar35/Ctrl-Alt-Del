import { useEffect, useRef, useState } from 'react'
import { useAgentStream } from '../useAgentStream.js'

// Araç adlarını öğrencinin anlayacağı cümleye çevirir (jüri bu paneli görünce agent'ı anlar)
const STEP = {
  get_profile: 'Profilin okunuyor',
  retrieve_curriculum: 'Konunun kazanımları getiriliyor',
  generate_check_question: 'Kontrol sorusu hazırlanıyor',
  evaluate_answer: 'Cevabın değerlendiriliyor',
  update_profile: 'İşe yarayan anlatım kaydediliyor',
}

export default function Learn({ student, onSwitch }) {
  const { events, busy, error, send, reset } = useAgentStream(student.id)
  const [text, setText] = useState('')
  const lastQ = events.findLastIndex((e) => e.type === 'check_question')
  const awaitingAnswer = lastQ >= 0 && !events.slice(lastQ).some((e) => e.type === 'user') && !busy
  // Her tool_call, sonrasında gelen aynı adlı tool_result ile eşleşir: sonuç gelmediyse hâlâ çalışıyor demektir
  const steps = events.filter((e) => e.type === 'tool_call').map((c) => {
    const r = events.slice(events.indexOf(c) + 1).find((e) => e.type === 'tool_result' && e.name === c.name)
    return { name: c.name, done: !!r, summary: r?.summary }
  })

  // Profilde "sesli okunsun" açıksa anlatımı tarayıcı sesiyle okur (backend gerekmez)
  const spoken = useRef(0)
  useEffect(() => {
    if (!student.preferences?.sesli_okunsun) return
    events.slice(spoken.current).forEach((e) => {
      if (e.type === 'explanation') speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(e.text), { lang: 'tr-TR' }))
    })
    spoken.current = events.length
  }, [events, student])

  const submit = (ev) => { ev.preventDefault(); if (text.trim() && !busy) { send(text.trim()); setText('') } }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
      <section aria-live="polite" className="space-y-3">
        <p className="text-black/60">Merhaba {student.name}. <button className="underline" onClick={onSwitch}>Öğrenciyi değiştir</button></p>
        {events.length === 0 && <p className="text-lg">Hangi konuda zorlanıyorsun? Örneğin: “iskelet sistemi”.</p>}
        {events.map((e, i) => <Bubble key={i} e={e} />)}
        {busy && <p className="text-black/60">Agent çalışıyor…</p>}
        {error && <p role="alert" className="rounded-lg bg-bad/10 p-3 text-bad">Bir sorun oluştu: {error}. Tekrar dene.</p>}
        <form onSubmit={submit} className="flex gap-2 pt-2">
          <input value={text} onChange={(e) => setText(e.target.value)} disabled={busy}
            aria-label={awaitingAnswer ? 'Cevabın' : 'Konu'}
            placeholder={awaitingAnswer ? 'Cevabını yaz' : 'Zorlandığın konuyu yaz'}
            className="min-w-0 flex-1 rounded-lg border border-black/20 bg-white px-3 py-2" />
          <button disabled={busy || !text.trim()} className="rounded-lg bg-brand px-4 py-2 text-white disabled:opacity-50">
            {awaitingAnswer ? 'Cevapla' : 'Anlat'}
          </button>
        </form>
        {events.length > 0 && <button onClick={reset} className="text-sm underline">Yeni konu</button>}
      </section>

      <aside className="h-fit rounded-xl border border-black/10 bg-white p-4">
        <h3 className="mb-2 font-medium">Agent adımları</h3>
        {steps.length === 0 ? <p className="text-sm text-black/50">Henüz adım yok.</p> : (
          <ol className="space-y-2 border-l-2 border-brand/30 pl-3 text-sm">
            {steps.map((s, i) => (
              <li key={i}>
                <p>{STEP[s.name] ?? s.name}</p>
                <p className="text-xs text-black/50">{s.done ? 'Tamamlandı' : 'Çalışıyor…'}</p>
                {s.summary && <p className="text-xs">{s.summary}</p>}
              </li>
            ))}
          </ol>
        )}
      </aside>
    </div>
  )
}

function Bubble({ e }) {
  if (e.type === 'user') return <p className="ml-auto w-fit max-w-[85%] rounded-xl bg-brand px-3 py-2 text-white">{e.text}</p>
  if (e.type === 'explanation') return (
    <div className="space-y-2 rounded-xl bg-white p-4 shadow-sm">
      <p className="text-sm text-black/50">Anlatım: {e.analogy_domain} üzerinden</p>
      <p className="leading-relaxed">{e.text}</p>
      {e.limit && <p className="rounded-lg border-l-4 border-signal bg-signal/15 p-3 text-sm"><b>Analoji burada ayrılıyor.</b> {e.limit}</p>}
    </div>
  )
  if (e.type === 'check_question') return <p className="rounded-xl border-2 border-brand/40 bg-white p-4 font-medium">{e.question}</p>
  if (e.type === 'evaluation') return <p className={`rounded-lg p-3 ${e.correct ? 'bg-good/15' : 'bg-bad/10'}`}>{e.correct ? 'Doğru. ' : 'Henüz değil. '}{e.note}</p>
  if (e.type === 'safety' || e.type === 'handoff') return <p role="alert" className="rounded-xl bg-white p-4 ring-2 ring-brand/40">{e.text}</p> // safety: kriz yönlendirmesi, handoff: agent denemeleri bitirip öğretmene yönlendirir. İkisi de sakin, ayrı kart
  return null
}
