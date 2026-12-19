import { useRef } from 'react'
import { useA11y } from './a11y.jsx'
const OPTIONS = [
  ['readable', 'Okunaklı yazı', 'Harf ve kelime aralıklarını açar, satırları daha rahat okunur yapar.'],
  ['large', 'Büyük yazı', 'Yazıları %25 büyütür.'],
  ['tts', 'Sesli oku', 'Metinlerin yanında Dinle düğmesi gösterir.'],
  ['stepwise', 'Adım adım göster', 'Anlatımı küçük parçalar hâlinde açar.'],
  ['calm', 'Sakin görünüm', 'Hareketi azaltır ve agent adımlarını daraltır.'],
]
export default function A11yPanel({ student }) {
  const dialog = useRef(null)
  const { prefs, toggle } = useA11y()
  return <>
    <button type="button" className="a11y-toggle" aria-label="Görünüm ve okuma" title="Görünüm ve okuma" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><span aria-hidden="true">Aa</span></button>
    <dialog ref={dialog} className="a11y-dialog" aria-labelledby="a11y-title">
      <div className="a11y-heading"><div><p className="eyebrow">Benim için kolaylaştır</p><h2 id="a11y-title">Görünüm ve okuma</h2></div><button type="button" className="secondary-button" onClick={() => dialog.current?.close()}>Kapat</button></div>
      <p className="muted text-sm">{student ? `${student.name} için` : 'Öğrenci seçilene kadar misafir için'} bu tarayıcıda saklanır. İstediğin ayarları kendin seçebilirsin.</p>
      <div className="a11y-options">{OPTIONS.map(([k,label,description]) => <label className="preference a11y-option" key={k}>
        <input type="checkbox" role="switch" checked={prefs[k]} onChange={() => toggle(k)} aria-labelledby={`a11y-${k}`} aria-describedby={`a11y-desc-${k}`} />
        <span><strong id={`a11y-${k}`}>{label}</strong><span id={`a11y-desc-${k}`} className="muted block text-sm">{description}</span></span>
      </label>)}</div>
    </dialog>
  </>
}
