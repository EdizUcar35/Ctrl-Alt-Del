import { useState } from 'react'
import { splitSentences } from './sentences.mjs'
import Speak from './Speak.jsx'
export default function StepwiseText({ text }) {
  const parts = splitSentences(text)
  const [shown, setShown] = useState(1)
  if (!parts.length) return null
  const count = Math.min(shown, parts.length)
  return <div className="stepwise-text">
    <div className="stepwise-progress"><progress value={count} max={parts.length} aria-label="Anlatım ilerlemesi"/><span role="status">{count} / {parts.length}</span></div>
    <div className="stepwise-parts">{parts.slice(0,count).map((part,i)=><p key={i}>{part}</p>)}</div>
    <Speak text={parts.slice(0,count).join(' ')} />
    {parts.length > 1 && <button type="button" className="secondary-button stepwise-next" onClick={() => setShown(n => n >= parts.length ? 1 : n + 1)}>{count < parts.length ? `Devam (${count}/${parts.length})` : 'Başa dön'}</button>}
  </div>
}
