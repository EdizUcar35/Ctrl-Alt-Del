import test from 'node:test'
import assert from 'node:assert/strict'
import { createSseParser, readAgentEvents, resolveTurn, agentSteps } from '../src/streamProtocol.mjs'
import { validateInterests } from '../src/profileValidation.mjs'
import * as mock from '../src/mock.js'
const id = 'ab'.repeat(16)
const question = { type: 'check_question', question: 'Dirsek?', session_id: id }
const done = { type: 'done' }
const frame = e => `data: ${JSON.stringify(e)}\n\n`
const fromChunks = chunks => new ReadableStream({ start(c) { for (const chunk of chunks) c.enqueue(chunk); c.close() } })
const bytes = text => new TextEncoder().encode(text)

test('SSE supports arbitrary split boundaries and CRLF', () => {
  const events = []
  const parser = createSseParser(e => events.push(e))
  const text = ': heartbeat\r\n\r\n' + frame(question).replaceAll('\n', '\r\n') + frame(done)
  for (const char of text) parser.feed(char)
  assert.deepEqual(events, [question, done])
})
test('SSE decodes split UTF-8 bytes, coalesced events and multiline data', async () => {
  const event = { type: 'explanation', text: 'Öğrenci, Türkçe: ğüşöçİ' }
  const b = bytes(frame(event) + 'data: {"type":\ndata: "done"}\n\n')
  const events = []
  await readAgentEvents(fromChunks([...b].map(x => Uint8Array.of(x))), e => events.push(e))
  assert.deepEqual(events, [event, done])
})
test('Missing done is not a successful turn', async () => {
  await assert.rejects(readAgentEvents(fromChunks([bytes(frame(question))]), () => {}), /tamamlanmadan/)
})
test('Malformed JSON and wrong event shape fail visibly', async () => {
  for (const value of ['data: {broken}\n\n', 'data: {}\n\n']) {
    await assert.rejects(readAgentEvents(fromChunks([bytes(value)]), () => {}))
  }
})
test('Done cancels open stream instead of leaving loading state active', async () => {
  let canceled = false
  const body = new ReadableStream({ start(c) { c.enqueue(bytes(frame(done))) }, cancel() { canceled = true } })
  await readAgentEvents(body, () => {})
  assert.equal(canceled, true)
})
test('First question, wrong answer and replacement session', () => {
  assert.deepEqual(resolveTurn([question, done]), { phase: 'answer', session: id, error: null })
  const replacement = { ...question, session_id: 'cd'.repeat(16) }
  assert.equal(resolveTurn([{ type: 'evaluation', correct: false }, replacement, done]).session, replacement.session_id)
})
test('Correct and final wrong answer clear session', () => {
  assert.deepEqual(resolveTurn([{ type: 'evaluation', correct: true }, done]), { phase: 'complete', session: null, error: null })
  assert.deepEqual(resolveTurn([{ type: 'evaluation', correct: false }, { type: 'handoff' }, done]), { phase: 'handoff', session: null, error: null })
  assert.equal(resolveTurn([{ type: 'evaluation', correct: false }, done]).phase, 'failed')
})
test('Safety and handoff are terminal, error plus handoff is not duplicated', () => {
  assert.deepEqual(resolveTurn([question, { type: 'safety' }, done]), { phase: 'safety', session: null, error: null })
  assert.deepEqual(resolveTurn([{ type: 'error', message: 'Model yok' }, { type: 'handoff', text: 'Model yok' }, done]), { phase: 'handoff', session: null, error: null })
  assert.equal(resolveTurn([{ type: 'error', message: 'Model yok' }, done]).error, 'Model yok')
})
test('Missing session ID or question cannot unlock answer field', () => {
  assert.equal(resolveTurn([{ ...question, session_id: 'bad' }, done]).phase, 'failed')
  assert.equal(resolveTurn([done]).phase, 'failed')
})
test('Repeated tool calls each match only one result', () => {
  const events = [{ type: 'tool_call', name: 'a' }, { type: 'tool_result', name: 'a', summary: '1' }, { type: 'tool_call', name: 'a' }, { type: 'tool_call', name: 'a' }, { type: 'tool_result', name: 'a', summary: '2' }]
  const steps = agentSteps(events, false)
  assert.deepEqual(steps.map(s => s.summary), ['1', '2', ''])
  assert.deepEqual(steps.map(s => s.done), [true, true, false])
  assert.equal(steps[2].status, 'Sonuç alınamadı')
})
test('Profile limits: valid Turkish, empty list, max count, length and characters', () => {
  assert.deepEqual(validateInterests(' futbol, müzik, masa tenisi '), { interests: ['futbol', 'müzik', 'masa tenisi'] })
  assert.deepEqual(validateInterests(''), { interests: [] })
  for (const value of ['a', 'x'.repeat(41), 'robotik123', Array(9).fill('müzik').join(',')]) assert.ok(validateInterests(value).error)
})
test('Mock profile save is consistent with list', async () => {
  const [s] = await mock.students()
  const next = await mock.saveStudent(s.id, { interests: ['müzik'], preferences: s.preferences })
  assert.deepEqual((await mock.students())[0], next)
})
test('Mock fixture exercises answer, wrong alternative, correct and three wrong handoff', async () => {
  const run = async (message, session) => { const events = []; await mock.stream(message, e => events.push(e), session); return { events, ...resolveTurn(events) } }
  let first = await run('dirsek', null)
  assert.equal(first.phase, 'answer')
  let wrong = await run('yanlış', first.session)
  assert.notEqual(wrong.session, first.session)
  assert.notEqual(wrong.events.find(e => e.type === 'explanation').analogy_domain, first.events.find(e => e.type === 'explanation').analogy_domain)
  assert.equal((await run('destek noktası', wrong.session)).phase, 'complete')
  wrong = await run('yanlış', wrong.session)
  assert.equal((await run('yanlış', wrong.session)).phase, 'handoff')
  assert.equal((await run('/test-error', null)).phase, 'handoff')
  assert.equal((await run('/test-safety', null)).phase, 'safety')
})
