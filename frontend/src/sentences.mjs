export function splitSentences(text) {
  const input = typeof text === 'string' ? text.trim() : ''
  if (!input) return []
  if (typeof Intl.Segmenter === 'function') return Array.from(new Intl.Segmenter('tr', { granularity: 'sentence' }).segment(input), item => item.segment.trim()).filter(Boolean)
  return input.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean)
}
