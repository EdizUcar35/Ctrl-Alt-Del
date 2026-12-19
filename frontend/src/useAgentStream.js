import { useCallback, useRef, useState } from 'react'
import { MOCK } from './api.js'
import * as mock from './mock.js'

// Agent'ın olaylarını (SSE) okuyup sırayla `events` listesine ekler.
// Olay tipleri: tool_call, tool_result, explanation, check_question, evaluation, safety, done, error
export function useAgentStream(studentId) {
  const [events, setEvents] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const session = useRef(null)

  const send = useCallback(async (message) => {
    setBusy(true); setError(null)
    const push = (ev) => { if (ev.session_id) session.current = ev.session_id; setEvents((e) => [...e, ev]) }
    push({ type: 'user', text: message })
    try {
      if (MOCK) { await mock.stream(message, push); return }
      const r = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_id: studentId, session_id: session.current, message }),
      })
      if (!r.ok || !r.body) throw new Error(`Sunucu hatası (${r.status})`)
      const reader = r.body.getReader(), dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const parts = buf.split('\n\n'); buf = parts.pop()      // her olay boş satırla biter
        for (const p of parts) {
          const line = p.split('\n').find((l) => l.startsWith('data:'))
          if (line) push(JSON.parse(line.slice(5)))
        }
      }
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }, [studentId])

  const reset = useCallback(() => { setEvents([]); session.current = null; setError(null) }, [])
  return { events, busy, error, send, reset }
}
