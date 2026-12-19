import { useRef, useState } from 'react'
import { api } from '../api.js'
import { validateInterests } from '../profileValidation.mjs'

const PREFS = [
  ['kisa_parcalar', 'Kısa parçalar halinde anlat', 'Uzun açıklamaları daha küçük adımlara böl.'],
  ['ornekle_basla', 'Örnekle başla', 'Önce tanıdık bir örnek, sonra kavram.'],
  ['sesli_okunsun', 'Sesli okunsun', 'Destekleyen tarayıcılarda anlatımı sesli oku.'],
]
export default function Profile({ student, onSaved }) {
  const [interests, setInterests] = useState((student.interests ?? []).join(', '))
  const [prefs, setPrefs] = useState(() => Object.fromEntries(PREFS.map(([k]) => [k, !!student.preferences?.[k]])))
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)
  const inFlight = useRef(false)
  const save = async e => {
    e.preventDefault()
    if (inFlight.current) return
    const result = validateInterests(interests)
    if (result.error) { setStatus({ error: true, text: result.error }); return }
    inFlight.current = true; setSaving(true); setStatus(null)
    try {
      const updated = await api.saveStudent(student.id, { interests: result.interests, preferences: prefs })
      if (!updated || updated.id !== student.id) throw new Error('Sunucu güncel profili döndürmedi.')
      setInterests((updated.interests ?? []).join(', '))
      setPrefs(Object.fromEntries(PREFS.map(([k]) => [k, !!updated.preferences?.[k]])))
      onSaved(updated); setStatus({ error: false, text: 'Profilin kaydedildi.' })
    } catch (err) { setStatus({ error: true, text: `Kaydedilemedi: ${err.message}` }) }
    finally { inFlight.current = false; setSaving(false) }
  }
  return (
    <section aria-labelledby="profile-title" className="profile-screen">
      <div className="screen-heading"><div><p className="eyebrow">Öğrenme tercihleri</p><h2 id="profile-title">Profilim</h2><p className="muted">Anlatımları kendine göre düzenle. Tercihlerini istediğin zaman değiştirebilirsin.</p></div><span className="profile-identity"><span className="avatar" aria-hidden="true">{student.name?.[0] || '?'}</span>{student.name}</span></div>
      <form className="panel profile-form" onSubmit={save}>
        <fieldset disabled={saving} className="space-y-5">
          <legend className="section-title">İlgi alanlarım</legend>
          <label htmlFor="interests" className="field-label">İlgi alanlarını virgülle ayır</label>
          <input id="interests" value={interests} onChange={e => { setInterests(e.target.value); setStatus(null) }} aria-describedby="interests-hint" maxLength={400} placeholder="Örn. futbol, robotik, müzik" />
          <p id="interests-hint" className="muted text-sm">En fazla 8 alan; her biri 2–40 karakter. Harf, boşluk, tire ve kesme işareti kullan. Kişisel veya sağlık bilgisi yazma.</p>
        </fieldset>
        <fieldset disabled={saving} className="preferences"><legend className="section-title">Nasıl anlatılsın?</legend>
          {PREFS.map(([k, label, hint]) => <label key={k} className="preference"><input type="checkbox" checked={!!prefs[k]} onChange={e => { setPrefs({ ...prefs, [k]: e.target.checked }); setStatus(null) }} /><span><strong>{label}</strong><span className="muted block text-sm">{hint}</span></span></label>)}
        </fieldset>
        <div className="notice"><strong>Tercihler bir etiket değildir.</strong><p>Agent, ilgi alanlarını ve denemeleri kullanarak anlatımı uyarlamaya çalışır.</p></div>
        <button type="submit" disabled={saving} className="primary-button">{saving ? 'Kaydediliyor…' : 'Profili kaydet'}</button>
        {status && <p role={status.error ? 'alert' : 'status'} className={`notice ${status.error ? 'notice-error' : 'notice-good'}`}>{status.text}</p>}
      </form>
    </section>
  )
}
