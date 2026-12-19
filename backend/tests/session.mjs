// Gerçek hook'u üç FastAPI yanıtıyla çalıştır. React ve ağ yerine küçük test
// bağımlılıkları kullanılır. Frontend dosyaları değiştirilmez.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SourceTextModule } from 'node:vm'

const events = JSON.parse(readFileSync(0, 'utf8'))
const source = readFileSync(new URL('../../frontend/src/useAgentStream.js', import.meta.url), 'utf8')
const hook = new SourceTextModule(source)
const imports = {
  react: 'export const useEffect = () => {}, useCallback = fn => fn, useRef = current => ({current}), useState = initial => [initial, () => {}]',
  './api.js': 'export const MOCK = false, responseError = async () => "http error"',
  './mock.js': 'export {}',
  './streamProtocol.mjs': readFileSync(new URL('../../frontend/src/streamProtocol.mjs', import.meta.url), 'utf8'),
}
const protocol = new SourceTextModule(imports['./streamProtocol.mjs'])
await hook.link(name => name === './streamProtocol.mjs' ? protocol : new SourceTextModule(imports[name]))
await hook.evaluate()

const requests = []
globalThis.fetch = async (url, options) => {
  const turn = requests.length
  requests.push([url, JSON.parse(options.body)])
  const frames = events[turn].map(e => 'data: ' + JSON.stringify(e) + '\n\n').join('')
  const bytes = new TextEncoder().encode(frames)
  return new Response(new ReadableStream({
    start(controller) {
      // Bölünmüş UTF-8 ve olay sınırlarını da dene.
      for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7))
      controller.close()
    }
  }), {headers: {'Content-Type': 'text/event-stream'}})
}

const {send} = hook.namespace.useAgentStream(1)
for (const message of ['Eklemler', 'hayır', 'evet']) await send(message)
const ids = events.slice(0, 2).map(turn => turn.find(e => e.type === 'check_question').session_id)
assert.notEqual(ids[0], ids[1])
assert.deepEqual(requests.map(([url]) => url), Array(3).fill('/api/chat'))
assert.deepEqual(requests.map(([, body]) => body.session_id), [null, ...ids])
const failure = protocol.namespace.resolveTurn(events[3])
assert.equal(failure.phase, 'failed')
assert.equal(failure.session, null)
assert.equal(failure.error, events[3].find(e => e.type === 'error').message)
