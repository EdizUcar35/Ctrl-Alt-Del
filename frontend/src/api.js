// Backend ile konuşan tek yer. Ekranlar fetch'i doğrudan çağırmaz, buradan çağırır.
import * as mock from './mock.js'
export const MOCK = import.meta.env.VITE_USE_MOCK === 'true'

async function j(url, opts) {
  const r = await fetch(url, opts)
  if (!r.ok) throw new Error(`Sunucu hatası (${r.status})`)
  return r.json()
}
const body = (method, data) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })

export const api = {
  students: () => (MOCK ? mock.students() : j('/api/students')),
  saveStudent: (id, data) => (MOCK ? Promise.resolve(data) : j(`/api/students/${id}`, body('PATCH', data))),
  teacherSummary: () => (MOCK ? mock.teacherSummary() : j('/api/teacher/summary')),
}
