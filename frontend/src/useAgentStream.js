import { useCallback, useEffect, useRef, useState } from 'react'
import { MOCK, responseError } from './api.js'
import * as mock from './mock.js'
import { readAgentEvents, resolveTurn } from './streamProtocol.mjs'

export function useAgentStream(studentId) {
  const [events, setEvents] = useState([])
  const [phase, setPhase] = useState('ready')
  const [error, setError] = useState(null)
  const session = useRef(null)
  const phaseRef = useRef('ready')
  const active = useRef(null)
  const changePhase = useCallback(next => { phaseRef.current = next; setPhase(next) }, [])

  useEffect(() => () => { active.current?.abort(); active.current = null }, [])

  const send = useCallback(async (message) => {
    if (active.current || !['ready', 'answer'].includes(phaseRef.current)) return
    message = message.trim()
    if (!message || message.length > 800) return
    const controller = new AbortController()
    active.current = controller
    const previousSession = session.current
    session.current = null // consumed by the backend; never reuse after an uncertain result
    changePhase('busy'); setError(null)
    const turn = []
    const push = ev => {
      if (active.current !== controller || controller.signal.aborted) return
      turn.push(ev)
      setEvents(old => [...old, ev])
    }
    push({ type: 'user', text: message })
    try {
      if (MOCK) {
        await mock.stream(message, push, previousSession, controller.signal)
      } else {
        const r = await fetch('/api/chat', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
          body: JSON.stringify({ student_id: studentId, session_id: previousSession, message }),
          signal: controller.signal,
        })
        if (!r.ok) throw new Error(await responseError(r))
        if (!r.body || !r.headers.get('content-type')?.includes('text/event-stream')) {
          throw new Error('Sunucu geçerli bir agent akışı döndürmedi.')
        }
        await readAgentEvents(r.body, push)
      }
      if (active.current !== controller || controller.signal.aborted) return
      const result = resolveTurn(turn)
      session.current = result.session
      setError(result.error); changePhase(result.phase)
    } catch (e) {
      if (active.current === controller && !controller.signal.aborted) {
        setError(e.message || 'Bağlantı hatası.'); changePhase('failed')
      }
    } finally {
      if (active.current === controller) active.current = null
    }
  }, [studentId, changePhase])

  const cancel = useCallback(() => {
    const controller = active.current
    if (!controller) return
    active.current = null; session.current = null; controller.abort()
    setError('İstek durduruldu. Yeni konu ile devam edebilirsin.'); changePhase('failed')
  }, [changePhase])

  const reset = useCallback(() => {
    if (active.current) return
    setEvents([]); session.current = null; setError(null); changePhase('ready')
  }, [changePhase])
  return { events, busy: phase === 'busy', phase, error, send, reset, cancel }
}
