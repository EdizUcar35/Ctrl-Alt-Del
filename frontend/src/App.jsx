import { useEffect, useState } from 'react'
import { api } from './api.js'
import Learn from './screens/Learn.jsx'
import Profile from './screens/Profile.jsx'
import Teacher from './screens/Teacher.jsx'

const TABS = [['learn', 'Öğren'], ['profile', 'Profilim'], ['teacher', 'Öğretmen paneli']]

export default function App() {
  const [students, setStudents] = useState(null)
  const [error, setError] = useState(null)
  const [student, setStudent] = useState(null) // seçili öğrenci (giriş yok, demo profili seçilir)
  const [tab, setTab] = useState('learn')

  useEffect(() => { api.students().then(setStudents).catch((e) => setError(e.message)) }, [])

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <h1 className="text-xl font-semibold">Ctrl Alt Del</h1>
        <nav className="flex gap-1" aria-label="Ana menü">
          {TABS.map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} aria-current={tab === id}
              className={`rounded-lg px-3 py-2 text-sm ${tab === id ? 'bg-brand text-white' : 'hover:bg-black/5'}`}>{label}</button>
          ))}
        </nav>
      </header>

      {tab === 'teacher' ? <Teacher /> : !student ? (
        <section>
          <h2 className="mb-1 text-2xl font-semibold">Kim öğreniyor?</h2>
          <p className="mb-5 text-black/60">Demo için bir öğrenci seç. Giriş gerekmiyor.</p>
          {error && <p role="alert" className="text-bad">Öğrenciler yüklenemedi: {error}</p>}
          {!students && !error && <p>Yükleniyor…</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {students?.map((s) => (
              <button key={s.id} onClick={() => setStudent(s)} className="rounded-xl border border-black/10 bg-white p-4 text-left hover:border-brand">
                <p className="font-medium">{s.name}, {s.grade}. sınıf</p>
                <p className="text-sm text-black/60">İlgi alanları: {s.interests?.join(', ')}</p>
              </button>
            ))}
          </div>
        </section>
      ) : tab === 'profile' ? (
        <Profile student={student} onSaved={setStudent} />
      ) : (
        <Learn key={student.id} student={student} onSwitch={() => setStudent(null)} />
      )}
    </div>
  )
}
