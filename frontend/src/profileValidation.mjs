// Mirrors non-clinical input limits; backend remains the authority for validation.
export function validateInterests(value) {
  const interests = value.split(',').map(s => s.trim()).filter(Boolean)
  if (interests.length > 8) return { error: 'En fazla 8 ilgi alanı ekleyebilirsin.' }
  if (interests.some(s => [...s].length < 2 || [...s].length > 40)) return { error: 'Her ilgi alanı 2–40 karakter olmalı.' }
  if (interests.some(s => !/^[\p{L} '\-’]+$/u.test(s))) return { error: 'İlgi alanlarında yalnızca harf, boşluk, tire ve kesme işareti kullan.' }
  return { interests }
}
