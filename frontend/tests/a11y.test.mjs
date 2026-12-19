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
import { ageGroup, gradeLabel, learningCopy } from '../src/ageProfiles.mjs'
import { students } from '../src/mock.js'
test('Four age groups and their labels match the roadmap', async () => {
  assert.deepEqual([3,8,11,14].map(ageGroup),['cocuk','ortaokul','lise','universite'])
  assert.deepEqual([3,8,11,14].map(gradeLabel),['3. sınıf','8. sınıf · LGS','11. sınıf · YKS','Üniversite 2. sınıf'])
  assert.deepEqual((await students()).map(s=>s.grade),[3,8,11,14])
  assert.equal(ageGroup(null),'default'); assert.equal(learningCopy(14).question,'Kavram kontrolü')
})
import { splitSentences } from '../src/sentences.mjs'
test('Stepwise display preserves all sentence text and handles empty input', () => {
  assert.deepEqual(splitSentences('Kol döner. Dirsek destek noktasıdır! Nasıl?'), ['Kol döner.','Dirsek destek noktasıdır!','Nasıl?'])
  assert.deepEqual(splitSentences('   '),[])
  assert.deepEqual(splitSentences(null),[])
  assert.equal(splitSentences('Kuvvet 2.5 N.').join(' '),'Kuvvet 2.5 N.')
})
