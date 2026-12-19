import test from 'node:test'
import assert from 'node:assert/strict'
import { leverVisualIndex } from '../src/lessonVisuals.mjs'
import { readAgentEvents, resolveTurn } from '../src/streamProtocol.mjs'
import { preferenceKey, writePreferences, readPreferences, DEFAULTS } from '../src/a11yPrefs.mjs'
import { students } from '../src/mock.js'
const result = summary => ({ type: 'tool_result', name: 'generate_check_question', summary })
const lesson = text => ({ type: 'explanation', text })
const broad = { type: 'tool_result', name: 'retrieve_curriculum', summary: 'Destek ve Hareket Sistemi' }
const user = { type: 'user', text: 'Konu' }
const done = { type: 'done' }
const q = { type: 'check_question', question: 'Neden?', session_id: 'a'.repeat(32) }
test('Broad curriculum and incidental lever words cannot trigger an unrelated diagram', () => {
  for (const concept of ['Kıkırdak', 'Kemik dokusu', 'Eklem çeşitleri', 'Kas çeşitleri']) {
    assert.equal(leverVisualIndex([broad, result(concept), lesson('Dirsek ve kaldıraç başka konulardır.')]), -1)
  }
  assert.equal(leverVisualIndex([broad, lesson('Dirsek kaldıraç')]), -1)
})
test('Canonical lever concept shows one diagram even in simple child language', () => {
  assert.equal(leverVisualIndex([user, broad, result('Vücut kaldıraçları'), lesson('Kolun bükülür.'), user, result('Vücut kaldıraçları'), lesson('Yeni anlatım.')]), 3)
  assert.equal(leverVisualIndex([result(' VÜCUT KALDIRAÇLARI '), lesson('Örnek')]), 1)
})
test('Concept metadata cannot leak into another user turn', () => {
  assert.equal(leverVisualIndex([result('Vücut kaldıraçları'), user, lesson('Başka ders')]), -1)
  assert.equal(leverVisualIndex([result('Vücut kaldıraçları'), lesson(''), lesson('Başka ders')]), -1)
})
test('Mock IDs match backend seed and mock settings never share production keys', async () => {
  assert.deepEqual(Object.fromEntries((await students()).map(s => [s.name,s.id])), {'Deniz (demo)':1,'Elif (demo)':2,'Can (demo)':3,'Ada (demo)':4})
  const data = new Map(), storage = {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  writePreferences(storage, preferenceKey(1,true), {...DEFAULTS,large:true})
  assert.deepEqual(readPreferences(storage,preferenceKey(1)), DEFAULTS)
  assert.equal(readPreferences(storage,preferenceKey(1,true)).large,true)
})
test('Incomplete turns and empty questions cannot unlock answers or report success', () => {
  assert.equal(resolveTurn([q]).phase,'failed')
  for (const question of ['', '  ', null, {}]) assert.equal(resolveTurn([{...q,question},done]).phase,'failed')
  assert.equal(resolveTurn([{...q,session_id:[]},done]).phase,'failed')
  assert.equal(resolveTurn([q,done]).phase,'answer')
})
test('Done terminates even when trailing malformed data arrives in the same chunk', async () => {
  const seen = []
  const body = new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('data: {"type":"done"}\n\ndata: {broken}\n\n'));c.close()}})
  await readAgentEvents(body,e=>seen.push(e))
  assert.deepEqual(seen,[done])
})

test('Malformed known SSE payloads are rejected before reaching React', async () => {
  for (const event of [{type:'explanation',text:{}},{type:'check_question',question:null,session_id:q.session_id},{type:'evaluation',correct:'true',note:'x'},{type:'tool_result',name:'get_profile',summary:{}}]) {
    const seen = []
    const body = new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`));c.close()}})
    await assert.rejects(readAgentEvents(body,e=>seen.push(e)), /biçimi geçersiz/)
    assert.deepEqual(seen,[])
  }
})
