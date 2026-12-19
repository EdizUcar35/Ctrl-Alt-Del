import { useA11y } from './a11y.jsx'
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
export function stopSpeech() { if (canSpeak()) { try { window.speechSynthesis.cancel() } catch { /* Optional browser feature. */ } } }
export function speakText(text) {
  if (!canSpeak() || !text) return
  try {
    stopSpeech()
    const u = new window.SpeechSynthesisUtterance(text)
    u.lang = 'tr-TR'; u.rate = .95
    const voice = window.speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith('tr'))
    if (voice) u.voice = voice
    window.speechSynthesis.speak(u)
  } catch { /* Browser speech support varies. */ }
}
export default function Speak({ text }) {
  const { prefs } = useA11y()
  if (!prefs.tts || !canSpeak() || !text) return null
  return <button type="button" className="secondary-button speak-btn" onClick={() => speakText(text)}><span aria-hidden="true">◖))</span> Dinle</button>
}
