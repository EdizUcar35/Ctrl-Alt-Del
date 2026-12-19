import { useEffect, useState } from 'react'
import { useA11y } from './a11y.jsx'
export default function LeverAnimation() {
  const { prefs } = useA11y()
  const [playing, setPlaying] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = e => setReduced(e.matches)
    media.addEventListener?.('change',change)
    return () => media.removeEventListener?.('change',change)
  }, [])
  useEffect(() => { if (prefs.calm || reduced) setPlaying(false) }, [prefs.calm,reduced])
  return <figure className="lever-fig">
    <p className="eyebrow">Ders görseli · Sabit öğretim materyali</p>
    <svg viewBox="0 0 340 195" role="img" aria-label="Üçüncü tip kaldıraç: dirsek destek noktası, bisepsin çektiği önkol bölgesi kuvvet noktası, eldeki ağırlık yük. Kuvvet, destek ile yük arasındadır.">
      <rect x="25" y="28" width="24" height="108" rx="10" fill="#9298ab" />
      <g className={playing && !prefs.calm && !reduced ? 'lever-arm lifting' : 'lever-arm'} onAnimationEnd={() => setPlaying(false)}>
        <rect x="37" y="126" width="242" height="17" rx="8" fill="#909ce0" />
        <rect x="252" y="96" width="30" height="30" rx="5" fill="#e4ad3e" />
        <circle cx="104" cy="132" r="5" fill="#c97736" />
        <path d="M104 132 L63 61" stroke="#c97736" strokeWidth="6" strokeLinecap="round" />
      </g>
      <circle cx="37" cy="134" r="11" fill="#596ad2" stroke="currentColor" strokeWidth="1" />
      <path d="M37 149v13 M104 145v17 M268 145v17" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
      <g fill="currentColor" fontSize="11" textAnchor="middle"><text x="37" y="176">Destek</text><text x="104" y="176">Kuvvet</text><text x="268" y="176">Yük</text><text x="37" y="189">Dirsek</text><text x="104" y="189">Biseps</text><text x="268" y="189">Ağırlık</text></g>
    </svg>
    <figcaption>Dirsek destek noktasıdır. Bisepsin uyguladığı kuvvet, destek ve yük arasında yer alır. Bu, üçüncü tip kaldıraç örneğidir.</figcaption>
    {!prefs.calm && !reduced && <button type="button" className="secondary-button" onClick={() => setPlaying(v=>!v)}>{playing ? 'Hareketi durdur' : 'Hareketi göster'}</button>}
  </figure>
}
