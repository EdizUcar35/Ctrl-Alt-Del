// ONLY for Vite development. Explicitly synthetic data, never a production fallback.
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
let profiles
function data() {
  return profiles ??= [
    { id: 4, name: 'Ada (demo)', grade: 3, interests: ['hayvanlar', 'oyun parkı', 'çizim'], preferences: { kisa_parcalar: true, ornekle_basla: true, sesli_okunsun: true } },
    { id: 2, name: 'Elif (demo)', grade: 8, interests: ['futbol', 'koşu', 'spor'], preferences: { kisa_parcalar: true, ornekle_basla: true, sesli_okunsun: false } },
    { id: 1, name: 'Deniz (demo)', grade: 11, interests: ['fizik', 'basit makineler', 'robotik'], preferences: { kisa_parcalar: true, ornekle_basla: true, sesli_okunsun: false } },
    { id: 3, name: 'Can (demo)', grade: 14, interests: ['müzik', 'gitar', 'ses kaydı'], preferences: { kisa_parcalar: false, ornekle_basla: false, sesli_okunsun: false } },
  ]
}
export const students = async () => data().map(s => structuredClone(s))
export const saveStudent = async (id, patch) => {
  const s = data().find(s => s.id === id)
  if (!s) throw new Error('Öğrenci bulunamadı')
  Object.assign(s, patch); return structuredClone(s)
}
export const teacherSummary = async () => ({
  by_analogy: [{ domain: 'basit makineler', rate: 0.72, n: 18 }, { domain: 'futbol', rate: 0.55, n: 11 }],
  by_length: [{ bucket: 'kısa (<80 kelime)', rate: 0.7, n: 14 }, { bucket: 'uzun (80+)', rate: 0.5, n: 15 }],
  weak_concepts: [{ concept: 'eklem tipleri', wrong: 6 }, { concept: 'kemik-kas ilişkisi', wrong: 4 }],
})
export async function stream(message, push, sessionId, signal) {
  const emit = e => { if (!signal?.aborted) push(e) }
  const tool = async (name, summary) => { emit({ type: 'tool_call', name }); await wait(250); emit({ type: 'tool_result', name, summary }) }
  if (signal?.aborted) return
  // Explicit developer fixtures, not an AI evaluation.
  if (message.trim() === '/test-safety') { emit({ type: 'safety', text: '(mock) Derse ara verelim. Güvendiğin bir yetişkine ulaş.' }); emit({ type: 'done' }); return }
  if (message.trim() === '/test-error') { emit({ type: 'error', message: '(mock) Bağlantı hatası.' }); emit({ type: 'handoff', text: '(mock) Bağlantı hatası.' }); emit({ type: 'done' }); return }
  let wrong = 0
  if (sessionId) {
    wrong = Number(sessionId.slice(-1))
    const correct = /destek|dönme noktası|dayanak/i.test(message)
    await tool('evaluate_answer', '(mock) Test değerlendirmesi')
    await tool('update_profile', '(mock) Örnek kayıt')
    emit({ type: 'evaluation', correct, note: correct ? '(mock) Dirsek destek noktasıdır.' : '(mock) Destek noktası kavramını tekrar inceleyelim.' })
    if (correct) { emit({ type: 'done' }); return }
    wrong += 1
    if (wrong >= 3) { emit({ type: 'handoff', text: '(mock) Öğretmeninle birlikte yeniden incele.' }); emit({ type: 'done' }); return }
  } else {
    await tool('get_profile', '(mock) Örnek ilgi alanları')
    await tool('retrieve_curriculum', '(mock) Kemik-kas hareketi')
  }
  await tool('generate_check_question', 'Vücut kaldıraçları')
  const examples = [
    ['basit makineler', 'Kolun bir kaldıraç gibi çalışır. Dirsek dönme noktasıdır.', 'Kaldıraç tek parçadır; kol kemik, kas ve eklemlerden oluşur.'],
    ['futbol', 'Kale menteşesinde olduğu gibi hareket belirli bir nokta etrafında gerçekleşir.', 'Kale menteşesi kasların ürettiği kuvveti temsil etmez.'],
    ['robotik', 'Robot kolunun eklemi dönme noktasına benzer.', 'Robot motorları biyolojik kaslar değildir.'],
  ]
  const [analogy_domain, text, limit] = examples[wrong]
  const session_id = `${'a'.repeat(31)}${wrong}`
  emit({ type: 'explanation', analogy_domain, text: `(mock) ${text}`, limit: `(mock) ${limit}`, session_id })
  emit({ type: 'check_question', question: '(mock) Dirsek kaldıraçta neye karşılık gelir?', session_id })
  emit({ type: 'done' })
}
