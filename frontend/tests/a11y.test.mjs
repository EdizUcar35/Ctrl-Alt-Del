import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULTS, preferenceKey, readPreferences, writePreferences } from '../src/a11yPrefs.mjs'
const memory = () => { const m = new Map(); return { getItem: k => m.get(k), setItem: (k,v) => m.set(k,v) } }
test('Accessibility choices are isolated by student and survive reload', () => {
  const s = memory(), a = preferenceKey(1), b = preferenceKey(2)
  writePreferences(s,a,{...DEFAULTS,large:true}); writePreferences(s,b,{...DEFAULTS,calm:true})
  assert.deepEqual(readPreferences(s,a),{...DEFAULTS,large:true})
  assert.deepEqual(readPreferences(s,b),{...DEFAULTS,calm:true})
  assert.deepEqual(readPreferences(s,preferenceKey(null)),DEFAULTS)
})
test('Invalid, unavailable or unexpected stored settings use safe defaults', () => {
  const s = memory(); s.setItem('a','{'); assert.deepEqual(readPreferences(s,'a'),DEFAULTS)
  s.setItem('a',JSON.stringify({large:'true',calm:true,unknown:true})); assert.deepEqual(readPreferences(s,'a'),{...DEFAULTS,calm:true})
  assert.deepEqual(readPreferences({getItem(){throw Error()}},'a'),DEFAULTS)
  assert.doesNotThrow(()=>writePreferences({setItem(){throw Error()}},'a',DEFAULTS))
})
