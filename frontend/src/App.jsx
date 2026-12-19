import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api, MOCK } from './api.js'
import Learn from './screens/Learn.jsx'
import Profile from './screens/Profile.jsx'
import Teacher from './screens/Teacher.jsx'
import { A11yProvider } from './a11y.jsx'
import A11yPanel from './A11yPanel.jsx'
import { ageGroup, gradeLabel } from './ageProfiles.mjs'

const TABS = [['learn', 'Öğren'], ['profile', 'Profilim'], ['teacher', 'Öğretmen paneli']]

const THEME_KEY = 'ctrl-alt-del-theme'

function initialTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* Storage may be disabled. */ }
  return 'light'
}

export default function App() {
  const [theme, setTheme] = useState(initialTheme)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    try { window.localStorage.setItem(THEME_KEY, theme) } catch { /* Theme still works for this visit. */ }
  }, [theme])

  const [students, setStudents] = useState(null)
  const [error, setError] = useState(null)
  const [student, setStudent] = useState(null)
  const [tab, setTab] = useState('learn')
  const [reload, setReload] = useState(0)
  const [learningBusy, setLearningBusy] = useState(false)
  const profileNotice = useRef(null)
  useLayoutEffect(() => {
    document.documentElement.dataset.age = tab === 'teacher' ? 'default' : ageGroup(student?.grade)
    return () => { delete document.documentElement.dataset.age }
  }, [student?.grade, tab])

  useEffect(() => {
    if (tab === 'profile' && !student) profileNotice.current?.focus()
  }, [tab, student])

  useEffect(() => {
    let current = true
    setError(null); setStudents(null)
    api.students().then(data => {
      if (!Array.isArray(data)) throw new Error('Öğrenci listesi geçersiz.')
      if (current) setStudents(data)
    }).catch(e => { if (current) setError(e.message) })
    return () => { current = false }
  }, [reload])

  const onSaved = useCallback(updated => {
    setStudent(prev => prev?.id === updated.id ? updated : prev)
    setStudents(prev => prev?.map(s => s.id === updated.id ? updated : s) ?? prev)
  }, [])

  return (
    <A11yProvider key={student?.id ?? 'misafir'} studentId={student?.id} mock={MOCK}>
    <div className="app-shell">
      <a className="skip-link" href="#main-content">İçeriğe geç</a>
      <header className="app-header">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">C<span>↗</span></span>
          <div><h1>Ctrl Alt Del</h1><p>İlgi alanlarından öğrenmeye</p></div>
        </div>
        <nav className="app-nav" aria-label="Ana menü">
          {TABS.map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
              disabled={learningBusy && tab !== id} className={tab === id ? 'nav-active' : ''}>{label}</button>
          ))}
          <A11yPanel student={student} />
          <button type="button" className="theme-toggle"
            aria-label={theme === 'dark' ? 'Açık moda geç' : 'Karanlık moda geç'}
            title={theme === 'dark' ? 'Açık moda geç' : 'Karanlık moda geç'}
            onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}>
            <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {theme === 'dark' ? (
                <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>
              ) : (
                <path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z" />
              )}
            </svg>
          </button>
        </nav>
      </header>
      <div className="learning-path" aria-label="Öğrenme süreci"><span>01 · Analoji</span><span>02 · Kontrol sorusu</span><span>03 · Uyarlama</span></div>
      {MOCK && <p className="mock-notice" role="status">Geliştirme modu · Örnek veriler, gerçek agent yanıtı değildir.</p>}
      <main id="main-content" tabIndex={-1} className="main-content">
        {tab !== 'teacher' && !student && (
          <section aria-labelledby="select-title" className="selection-screen">
            {tab === 'profile' ? (
              <>
                <h2 id="select-title" className="text-2xl font-semibold mb-4">Profilim</h2>
                <div ref={profileNotice} tabIndex={-1} role="alert" className="notice notice-warn mb-6 flex items-start gap-3">
                  <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current font-bold">!</span>
                  <div className="min-w-0">
                    <strong>Önce bir öğrenci seçmelisin.</strong>
                    <p>Profilini açmak için aşağıdaki öğrenci kartlarından birini seç. Seçtiğin öğrencinin profili otomatik olarak açılacak.</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="hero">
                <p className="eyebrow">Kişiselleştirilmiş öğrenme</p>
                <h2 id="select-title">Zor geleni, tanıdık olanla öğren.</h2>
                <p>İlgi alanların üzerinden yeni bir anlatım keşfet. Bir kontrol sorusuyla anlayıp anlamadığını birlikte görelim.</p>
              </div>
            )}
            <h3 className="section-title">{tab === 'profile' ? 'Hangi öğrencinin profili?' : 'Kim öğreniyor?'}</h3>
            <p className="text-sm muted mb-4">{tab === 'profile' ? 'Demo profilleri · Giriş gerekmiyor.' : 'Öğrenmeye başlamak için bir demo öğrenci seç. Giriş gerekmiyor.'}</p>
            {error && <div role="alert" className="notice notice-error"><p>Öğrenciler yüklenemedi: {error}</p><button className="secondary-button" onClick={() => setReload(n => n + 1)}>Tekrar dene</button></div>}
            {!students && !error && <p role="status" className="panel">Öğrenciler yükleniyor…</p>}
            {students?.length === 0 && <p className="panel">Henüz demo profili yok. <button className="text-link" onClick={() => setReload(n => n + 1)}>Yenile</button></p>}
            <div className="student-grid">
              {students?.map(s => (
                <button key={s.id} onClick={() => setStudent(s)} className="student-card">
                  <span className="avatar" aria-hidden="true">{s.name?.[0] || '?'}</span>
                  <span className="min-w-0"><strong>{s.name}</strong><span className="muted block text-sm">{gradeLabel(s.grade)}</span><span className="interest-list">{s.interests?.length ? s.interests.join(' · ') : 'İlgi alanı eklenebilir'}</span></span>
                  <span className="card-arrow" aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          </section>
        )}
        {student && (
          // Keep the learning session mounted when switching tabs; don't discard pending questions.
          <div hidden={tab !== 'learn'}>
            <Learn key={student.id} student={student} active={tab === 'learn'} onBusy={setLearningBusy}
              onSwitch={() => { setStudent(null); setLearningBusy(false) }} />
          </div>
        )}
        {tab === 'profile' && student && <Profile key={student.id} student={student} onSaved={onSaved} />}
        {tab === 'teacher' && <Teacher />}
      </main>
      <footer className="app-footer">Ctrl Alt Del <span>·</span> İlgi ve denemelerle uyarlama; tanı veya kalıcı öğrenme etiketi yok.</footer>
    </div>
    </A11yProvider>
  )
}
