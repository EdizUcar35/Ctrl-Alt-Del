import { createContext, useContext, useLayoutEffect, useState } from 'react'
import { DEFAULTS, preferenceKey, readPreferences, writePreferences } from './a11yPrefs.mjs'
const Ctx = createContext(null)
function storage() { try { return window.localStorage } catch { return null } }
// App keys this provider by student ID; old preferences can never be saved under a new ID.
export function A11yProvider({ studentId, mock = false, children }) {
  const key = preferenceKey(studentId, mock)
  const [prefs, setPrefs] = useState(() => readPreferences(storage(), key))
  useLayoutEffect(() => {
    writePreferences(storage(), key, prefs)
    for (const name of ['readable', 'large', 'calm']) document.documentElement.dataset[name] = String(prefs[name])
    return () => { for (const name of ['readable', 'large', 'calm']) delete document.documentElement.dataset[name] }
  }, [key, prefs])
  function toggle(k) { if (Object.hasOwn(DEFAULTS, k)) setPrefs(p => ({ ...p, [k]: !p[k] })) }
  return <Ctx.Provider value={{ prefs, toggle }}>{children}</Ctx.Provider>
}
export function useA11y() { return useContext(Ctx) }
