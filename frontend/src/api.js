// Ekranlar JSON API çağrılarını buradan yapar. SSE ayrı hook'ta okunur.
import * as mock from './mock.js'
export const MOCK = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true'

export async function responseError(r) {
  const generic = `Sunucu hatası (${r.status})`
  try {
    const data = await r.json()
    if (typeof data.detail === 'string') return data.detail
    if (r.status === 422) return 'Girilen bilgiler geçersiz. Alan sınırlarını kontrol et.'
  } catch { /* HTML/proxy error or no JSON */ }
  return generic
}
async function j(url, opts) {
  const r = await fetch(url, opts)
  if (!r.ok) throw new Error(await responseError(r))
  return r.json()
}
const body = (method, data) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })

export const api = {
  students: () => (MOCK ? mock.students() : j('/api/students')),
  saveStudent: (id, data) => (MOCK ? mock.saveStudent(id, data) : j(`/api/students/${id}`, body('PATCH', data))),
  teacherSummary: () => (MOCK ? mock.teacherSummary() : j('/api/teacher/summary')),
}
