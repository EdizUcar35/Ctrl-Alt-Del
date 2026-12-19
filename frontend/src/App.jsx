import { useEffect, useState } from 'react'

// Geçici ekran: deploy'un uçtan uca çalıştığını gösterir. Kişi B bunu gerçek arayüzle değiştirecek.
export default function App() {
  const [health, setHealth] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then(setHealth)
      .catch((e) => setError(String(e)))
  }, [])

  return (
    <main style={{ fontFamily: 'system-ui', padding: 32 }}>
      <h1>Ctrl Alt Del — Group 13</h1>
      {health && <p>Backend: {health.status} · Veritabanı: {health.db} · Öğrenci sayısı: {health.students}</p>}
      {error && <p style={{ color: 'crimson' }}>Backend'e ulaşılamadı: {error}</p>}
      {!health && !error && <p>Kontrol ediliyor…</p>}
    </main>
  )
}
