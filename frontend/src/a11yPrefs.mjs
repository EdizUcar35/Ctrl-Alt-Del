export const DEFAULTS = Object.freeze({ readable: false, large: false, tts: false, stepwise: false, calm: false })
export function preferenceKey(studentId, mock = false) { return `a11y:${mock ? 'mock-v2:' : ''}${studentId ?? 'misafir'}` }
export function readPreferences(storage, key) {
  const result = { ...DEFAULTS }
  try {
    const saved = JSON.parse(storage?.getItem(key) || '{}')
    for (const k of Object.keys(DEFAULTS)) if (typeof saved?.[k] === 'boolean') result[k] = saved[k]
  } catch { /* Invalid or unavailable storage: use defaults. */ }
  return result
}
export function writePreferences(storage, key, prefs) {
  try { storage?.setItem(key, JSON.stringify(prefs)) } catch { /* Keep in-memory settings. */ }
}
