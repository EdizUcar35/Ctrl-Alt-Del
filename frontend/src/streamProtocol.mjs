// SSE transport and turn-state rules, independent of React and the LLM.
const isText = value => typeof value === 'string' && value.trim().length > 0
// Reject malformed known payloads before React can render an object as text.
function validEvent(event) {
  if (!event || typeof event.type !== 'string') return false
  switch (event.type) {
    case 'explanation': return isText(event.text) && (event.limit == null || typeof event.limit === 'string') && (event.analogy_domain == null || typeof event.analogy_domain === 'string')
    case 'check_question': return isText(event.question) && typeof event.session_id === 'string' && /^[a-f0-9]{32}$/.test(event.session_id)
    case 'evaluation': return typeof event.correct === 'boolean' && isText(event.note)
    case 'tool_call': return isText(event.name)
    case 'tool_result': return isText(event.name) && typeof event.summary === 'string'
    case 'safety': case 'handoff': return isText(event.text)
    case 'error': return isText(event.message)
    default: return true // Forward-compatible: unknown event types are not rendered.
  }
}
export function createSseParser(onEvent) {
  let buffer = ''
  function feed(chunk) {
    buffer += chunk
    for (;;) {
      const boundary = /\r?\n\r?\n/.exec(buffer)
      if (!boundary) return
      const frame = buffer.slice(0, boundary.index)
      buffer = buffer.slice(boundary.index + boundary[0].length)
      const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:'))
        .map(line => line.slice(5).replace(/^ /, '')).join('\n')
      if (!data) continue
      let event
      try { event = JSON.parse(data) } catch { throw new Error('Agent olay verisi okunamadı.') }
      if (!validEvent(event)) throw new Error('Agent olay biçimi geçersiz.')
      if (onEvent(event) === false) { buffer = ''; return }
    }
  }
  return { feed }
}

export async function readAgentEvents(body, onEvent) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let ended = false
  const parser = createSseParser(event => {
    if (ended) return
    onEvent(event)
    if (event.type === 'done') { ended = true; return false }
  })
  try {
    while (!ended) {
      const { done, value } = await reader.read()
      if (done) { parser.feed(decoder.decode()); break }
      parser.feed(decoder.decode(value, { stream: true }))
    }
    if (!ended) throw new Error('Agent bağlantısı tamamlanmadan kesildi. Yeni konu ile tekrar deneyebilirsin.')
  } finally {
    // done is terminal; also stop reading on parse/network failures.
    try { await reader.cancel() } catch { /* already closed */ }
    reader.releaseLock()
  }
}

export function resolveTurn(events) {
  if (!events.some(e => e.type === 'done')) return { phase: 'failed', session: null, error: 'Agent bağlantısı tamamlanmadan kesildi. Yeni konu ile tekrar deneyebilirsin.' }
  const safety = events.find(e => e.type === 'safety')
  const handoff = events.find(e => e.type === 'handoff')
  const failure = events.find(e => e.type === 'error')
  if (safety) return { phase: 'safety', session: null, error: null }
  if (handoff) return { phase: 'handoff', session: null, error: null }
  if (failure) return { phase: 'failed', session: null, error: failure.message || 'Ders tamamlanamadı.' }
  const evaluation = events.findLast(e => e.type === 'evaluation')
  const question = events.findLast(e => e.type === 'check_question')
  if (evaluation?.correct === true) return { phase: 'complete', session: null, error: null }
  if (question && typeof question.question === 'string' && question.question.trim() && typeof question.session_id === 'string' && /^[a-f0-9]{32}$/.test(question.session_id)) {
    return { phase: 'answer', session: question.session_id, error: null }
  }
  if (question) return { phase: 'failed', session: null, error: 'Kontrol sorusu veya oturum kimliği eksik ya da geçersiz.' }
  if (evaluation?.correct === false) return { phase: 'failed', session: null, error: 'Yeni kontrol sorusu veya yönlendirme alınamadı. Yeni konu ile tekrar deneyebilirsin.' }
  return { phase: 'failed', session: null, error: 'Agent bir kontrol sorusu göndermedi. Yeni konu ile tekrar deneyebilirsin.' }
}

// Pair repeated tool calls with their own result, not a later call's result.
export function agentSteps(events, busy) {
  const steps = []
  for (const e of events) {
    if (e.type === 'tool_call') steps.push({ name: e.name, done: false, summary: '' })
    if (e.type === 'tool_result') {
      const step = steps.find(s => !s.done && s.name === e.name)
      if (step) { step.done = true; step.summary = e.summary }
    }
  }
  return steps.map(s => ({ ...s, status: s.done ? 'Tamamlandı' : busy ? 'Çalışıyor…' : 'Sonuç alınamadı' }))
}
