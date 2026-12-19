import { useState } from 'react'
import { api } from '../api.js'

// Tanı/etiket YOK (ADR-0002): yalnızca ilgi alanı ve anlatım tercihleri. Öğrenci kendi profilini düzeltebilir (ADR-0009).
const PREFS = [['kisa_parcalar', 'Kısa parçalar halinde anlat'], ['ornekle_basla', 'Örnekle başla'], ['sesli_okunsun', 'Sesli okunsun']]

export default function Profile({ student, onSaved }) {
  const [interests, setInterests] = useState((student.interests ?? []).join(', '))
  const [prefs, setPrefs] = useState(student.preferences ?? {})
  const [status, setStatus] = useState(null)

  const save = async () => {
    setStatus('Kaydediliyor…')
    const next = { ...student, interests: interests.split(',').map((s) => s.trim()).filter(Boolean), preferences: prefs }
    try { await api.saveStudent(student.id, { interests: next.interests, preferences: prefs }); onSaved(next); setStatus('Kaydedildi') }
    catch (e) { setStatus(`Kaydedilemedi: ${e.message}`) }
  }

  return (
    <section className="max-w-xl space-y-5">
      <h2 className="text-2xl font-semibold">Profilim</h2>
      <label className="block">İlgi alanlarım (virgülle ayır)
        <input value={interests} onChange={(e) => setInterests(e.target.value)} className="mt-1 w-full rounded-lg border border-black/20 bg-white px-3 py-2" />
      </label>
      <fieldset className="space-y-2">
        <legend className="mb-1">Nasıl anlatılsın?</legend>
        {PREFS.map(([k, label]) => (
          <label key={k} className="flex items-center gap-2">
            <input type="checkbox" checked={!!prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} className="size-5" /> {label}
          </label>
        ))}
      </fieldset>
      <button onClick={save} className="rounded-lg bg-brand px-4 py-2 text-white">Kaydet</button>
      {status && <p role="status" className="text-sm text-black/60">{status}</p>}
    </section>
  )
}
