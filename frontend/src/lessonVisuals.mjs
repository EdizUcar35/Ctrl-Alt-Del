// Match the canonical concept emitted by generate_check_question, not the broad topic.
// Reset the association at each user turn so an earlier lesson cannot label a later one.
const normalize = value => typeof value === 'string' ? value.normalize('NFC').trim().toLocaleLowerCase('tr-TR') : ''
export function leverVisualIndex(events) {
  let concept = ''
  for (const [index, event] of events.entries()) {
    if (event.type === 'user') concept = ''
    if (event.type === 'tool_result' && event.name === 'generate_check_question') concept = normalize(event.summary)
    if (event.type === 'explanation') {
      if (concept === 'vücut kaldıraçları' && typeof event.text === 'string' && event.text.trim()) return index
      concept = ''
    }
  }
  return -1
}
