// SADECE GELİŞTİRME: backend hazır olana kadar arayüzü denemek için (VITE_USE_MOCK=true).
// Deploy'dan önce bu dosyayı ve api.js'teki mock satırlarını SİL — sahte AI yanıtı puan kaybettirir.
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
export const students = async () => [
  { id: 1, name: 'Deniz', grade: 7, interests: ['futbol', 'robotik'], preferences: { kisa_parcalar: true, ornekle_basla: true, sesli_okunsun: false } },
  { id: 2, name: 'Elif', grade: 7, interests: ['müzik'], preferences: { kisa_parcalar: false, ornekle_basla: true, sesli_okunsun: true } },
]
export const teacherSummary = async () => ({
  by_analogy: [{ domain: 'basit makineler', rate: 0.72, n: 18 }, { domain: 'futbol', rate: 0.55, n: 11 }],
  by_length: [{ bucket: 'kısa (<80 kelime)', rate: 0.7, n: 14 }, { bucket: 'uzun (80+)', rate: 0.5, n: 15 }],
  weak_concepts: [{ concept: 'eklem tipleri', wrong: 6 }, { concept: 'kemik-kas ilişkisi', wrong: 4 }],
})
export async function stream(message, push) {
  push({ type: 'tool_call', name: 'get_profile' }); await wait(500); push({ type: 'tool_result', name: 'get_profile', summary: '(mock) İlgi alanı: robotik' })
  push({ type: 'tool_call', name: 'retrieve_curriculum' }); await wait(500); push({ type: 'tool_result', name: 'retrieve_curriculum', summary: '(mock) Kazanım: kemik-kas hareketi' })
  push({ type: 'explanation', text: '(mock) Kolun bir kaldıraç gibi çalışır.', analogy_domain: 'basit makineler', limit: '(mock) Kaldıraç tek parçadır, kolun ise kemik+kas+eklem birlikte çalışır.' })
  push({ type: 'check_question', question: '(mock) Dirsek kaldıraçta neye karşılık gelir?' })
  push({ type: 'done' })
}
