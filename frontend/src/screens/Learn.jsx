import { useEffect, useRef, useState } from 'react'
import { useAgentStream } from '../useAgentStream.js'
import { agentSteps } from '../streamProtocol.mjs'
import { useA11y } from '../a11y.jsx'
import Speak, { canSpeak, stopSpeech } from '../Speak.jsx'
import { learningCopy } from '../ageProfiles.mjs'
import StepwiseText from '../StepwiseText.jsx'
import LeverAnimation from '../LeverAnimation.jsx'

const STEP = {
  get_profile: 'Profilin okunuyor', retrieve_curriculum: 'Konunun kazanımları getiriliyor',
  generate_check_question: 'Kontrol sorusu hazırlanıyor', evaluate_answer: 'Cevabın değerlendiriliyor',
  update_profile: 'Öğrenme denemesi kaydediliyor',
}
const PHASE = { ready: 'Konu seçimi', busy: 'Agent çalışıyor', answer: 'Cevabın bekleniyor', complete: 'Ders tamamlandı', handoff: 'Ders sonlandı', safety: 'Derse ara verildi', failed: 'Ders kesildi' }

export default function Learn({ student, active = true, onBusy, onSwitch }) {
  const { events, busy, phase, error, send, reset, cancel } = useAgentStream(student.id)
  const [text, setText] = useState('')
  const { prefs } = useA11y()
  const copy = learningCopy(student.grade)
  const [showSteps, setShowSteps] = useState(false)
  useEffect(() => { setShowSteps(false) }, [prefs.calm])
  const spoken = useRef(0)
  const inputRef = useRef(null)
  const awaitingAnswer = phase === 'answer'
  const canSend = phase === 'ready' || awaitingAnswer
  const steps = agentSteps(events, busy)
  // A static teaching aid, not model output. At most one per topic.
  const curriculumMatches = events.some(e => e.type === 'tool_result' && e.name === 'retrieve_curriculum' && /destek ve hareket/i.test(String(e.summary ?? '')))
  const visualIndex = events.findIndex(e => e.type === 'explanation' && (curriculumMatches || /kaldıraç|dirsek/i.test(String(e.text ?? ''))))

  useEffect(() => { onBusy?.(busy) }, [busy, onBusy])
  useEffect(() => () => stopSpeech(), [])
  useEffect(() => { stopSpeech() }, [active, prefs.tts, prefs.stepwise, student.preferences?.sesli_okunsun])
  useEffect(() => {
    if (!active || prefs.tts || prefs.stepwise || !student.preferences?.sesli_okunsun || !canSpeak()) {
      spoken.current = events.length; return
    }
    for (const event of events.slice(spoken.current)) {
      if (event.type === 'explanation' && event.text) {
        const utterance = new window.SpeechSynthesisUtterance(event.text)
        utterance.lang = 'tr-TR'
        try { window.speechSynthesis.speak(utterance) } catch { /* speech is optional */ }
      }
    }
    spoken.current = events.length
  }, [events, active, prefs.tts, prefs.stepwise, student.preferences?.sesli_okunsun])

  const newTopic = () => { stopSpeech(); spoken.current = 0; setText(''); reset(); requestAnimationFrame(() => inputRef.current?.focus()) }
  const submit = e => {
    e.preventDefault()
    if (canSend && text.trim()) { stopSpeech(); send(text); setText('') }
  }
  const terminal = !canSend && !busy
  return (
    <div className="learning-layout">
      <section className="learning-main" aria-labelledby="learn-title">
        <div className="screen-heading"><div><p className="eyebrow">Öğrenci alanı</p><h2 id="learn-title">Merhaba, {student.name}.</h2><p className="muted">Bir konuyu kendi ilgi alanlarından yola çıkarak öğren.</p></div><button className="secondary-button" disabled={busy} onClick={onSwitch}>Öğrenciyi değiştir</button></div>
        <div className="learning-status"><span className={`status-dot ${busy ? 'working' : ''}`} aria-hidden="true"/><span role="status">{PHASE[phase]}</span>{(prefs.tts || student.preferences?.sesli_okunsun) && canSpeak() && <button className="text-link ml-auto" onClick={stopSpeech}>Sesi durdur</button>}</div>
        <div className="messages" aria-live="polite" aria-relevant="additions text">
          {events.length === 0 && <div className="panel welcome"><h3>{copy.topic}</h3><p className="muted">Örneğin, iskelet sistemindeki kemik ve kas ilişkisini sor. Kişisel veya sağlık bilgisi paylaşma.</p><button className="example-button" onClick={() => { setText('Dirsek ve kaldıraç ilişkisi nasıl çalışır?'); inputRef.current?.focus() }}>Dirsek ve kaldıraç ilişkisi nasıl çalışır? <span aria-hidden="true">→</span></button></div>}
          {events.map((e, i) => <Bubble key={i} e={e} copy={copy} showLever={i === visualIndex} />)}
          {busy && <div className="flex flex-wrap items-center justify-between gap-2"><p className="muted text-sm" role="status">Agent çalışıyor…</p><button className="text-link text-sm" onClick={cancel}>İsteği durdur</button></div>}
          {error && <p role="alert" className="notice notice-error">{error}</p>}
          {terminal && phase === 'complete' && <div className="notice"><strong>Bu ders sona erdi.</strong><p>Öğretmen panelinden toplu denemeleri inceleyebilir veya yeni konuya başlayabilirsin.</p></div>}
        </div>
        <div className="composer panel">
          {terminal ? <><p className="muted text-sm">{phase === 'safety' ? 'Yönlendirmeyi dikkate al. Daha sonra yalnızca ders konusuyla yeni bir oturum açabilirsin.' : 'Yeni bir ders başlatmak için Yeni konu düğmesini kullan.'}</p><button className="primary-button" onClick={newTopic}>Yeni konu</button></> : (
            <form onSubmit={submit}>
              <label className="field-label" htmlFor="lesson-message">{awaitingAnswer ? 'Cevabın' : 'Ders konusu'}</label>
              <textarea id="lesson-message" ref={inputRef} rows={2} value={text} onChange={e => setText(e.target.value)} disabled={busy} maxLength={800}
                placeholder={awaitingAnswer ? 'Cevabını yaz…' : `${copy.topic}…`} aria-describedby="message-hint" />
              <div className="composer-actions"><span id="message-hint" className="muted text-xs">{text.length}/800 · Kişisel bilgi paylaşma.</span><button className="primary-button" disabled={busy || !text.trim()} type="submit">{busy ? 'Bekleniyor…' : awaitingAnswer ? 'Cevapla' : 'Anlat'}</button></div>
            </form>
          )}
          {events.length > 0 && !terminal && <button onClick={newTopic} disabled={busy} className="text-link text-sm">Yeni konu</button>}
        </div>
      </section>
      <aside className="agent-panel panel" aria-labelledby="agent-title">
        <p className="eyebrow">Şeffaf süreç</p><h3 id="agent-title">Agent adımları</h3><p className="muted text-sm">Sunucudan gelen araç çağrıları.</p>
        {prefs.calm && <button type="button" className="secondary-button agent-expand" aria-expanded={showSteps} onClick={() => setShowSteps(v => !v)}>{showSteps ? 'Adımları gizle' : 'Adımları göster'} ({steps.length})</button>}
        {(!prefs.calm || showSteps) && (steps.length === 0 ? <p className="empty-state">Henüz adım yok. Bir konu gönderdiğinde burada görünecek.</p> : (
          <ol className="steps">{steps.map((s, i) => <li key={i}><span className={`step-icon ${s.done ? 'step-done' : ''}`} aria-hidden="true">{s.done ? '✓' : i + 1}</span><div className="min-w-0"><p className="step-title">{STEP[s.name] ?? s.name}</p><p className="muted text-xs">{s.status}</p>{s.summary && <p className="step-summary">{s.summary}</p>}</div></li>)}</ol>
        ))}
      </aside>
    </div>
  )
}
function Bubble({ e, copy, showLever }) {
  const { prefs } = useA11y()
  if (e.type === 'user') return <div className="user-bubble"><p className="bubble-label">Sen</p><p>{e.text}</p></div>
  if (e.type === 'explanation') return <article className="panel explanation"><p className="eyebrow">Analoji ile anlatım</p><h3>{e.analogy_domain || 'Konu anlatımı'}</h3>{showLever && <LeverAnimation />}{prefs.stepwise ? <StepwiseText key={e.text} text={e.text} /> : <><p className="message-text">{e.text}</p><Speak text={e.text} /></>}{e.limit && <div className="analogy-limit"><strong>Analoji burada ayrılıyor</strong><p>{e.limit}</p><Speak text={e.limit} /></div>}</article>
  if (e.type === 'check_question') return <article className="question-card"><p className="eyebrow">{copy.question}</p><h3>{e.question}</h3><Speak text={e.question} /></article>
  if (e.type === 'evaluation') return <div className={`notice ${e.correct ? 'notice-good' : 'notice-warn'}`}><strong>{e.correct ? 'Doğru cevap.' : copy.wrong}</strong><p>{e.note}</p><Speak text={e.note} /></div>
  if (e.type === 'safety' || e.type === 'handoff') return <div role="alert" className="notice"><strong>{e.type === 'safety' ? 'Derse ara verelim' : 'Yönlendirme'}</strong><p>{e.text}</p></div>
  return null // error is shown once through hook state, or by the accompanying handoff card
}
