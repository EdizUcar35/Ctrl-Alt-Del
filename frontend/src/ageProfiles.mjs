export function ageGroup(grade) {
  const g = Number(grade)
  if (!Number.isInteger(g) || g < 1) return 'default'
  return g <= 4 ? 'cocuk' : g <= 8 ? 'ortaokul' : g <= 12 ? 'lise' : 'universite'
}
export function gradeLabel(grade) {
  const g = Number(grade)
  if (!Number.isInteger(g) || g < 1) return 'Sınıf belirtilmedi'
  return g >= 13 ? `Üniversite ${g - 12}. sınıf` : g === 8 ? '8. sınıf · LGS' : g === 11 || g === 12 ? `${g}. sınıf · YKS` : `${g}. sınıf`
}
export function learningCopy(grade) {
  switch (ageGroup(grade)) {
    case 'cocuk': return { question: 'Hadi bakalım, anladın mı?', wrong: 'Az kaldı! Bir de şöyle düşünelim.', topic: 'Neyi merak ediyorsun?' }
    case 'universite': return { question: 'Kavram kontrolü', wrong: 'Tekrar bakalım', topic: 'Çalışmak istediğin konu' }
    default: return { question: 'Anladığını kontrol edelim', wrong: 'Henüz değil.', topic: 'Zorlandığın konuyu yaz' }
  }
}
