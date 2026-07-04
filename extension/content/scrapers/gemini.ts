import type { ConversationExport, ConversationMessage } from '../../lib/schema'

// Gemini renders user queries in .query-text and model responses in .model-response-text.
// Falls back to role-based message containers if those selectors miss.
const USER_SEL  = '.query-text, [data-message-role="user"]'
const MODEL_SEL = '.model-response-text, .response-content, [data-message-role="model"]'

export function scrape(): ConversationExport | null {
  type Tagged = { el: HTMLElement; role: ConversationMessage['role'] }

  const userEls:  Tagged[] = Array.from(document.querySelectorAll<HTMLElement>(USER_SEL))
    .map(el => ({ el, role: 'user' }))
  const modelEls: Tagged[] = Array.from(document.querySelectorAll<HTMLElement>(MODEL_SEL))
    .map(el => ({ el, role: 'assistant' }))

  if (userEls.length === 0 && modelEls.length === 0) return null

  const tagged = [...userEls, ...modelEls].sort((a, b) => {
    const pos = a.el.compareDocumentPosition(b.el)
    return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
  })

  const messages: ConversationMessage[] = tagged.flatMap(({ el, role }) => {
    const content = (el.textContent ?? '').trim()
    if (!content) return []
    return [{ role, content }]
  })

  const title = document.title.replace('- Gemini', '').trim() || null

  return {
    version: '1',
    platform: 'gemini',
    title,
    created_at: new Date().toISOString(),
    exported_at: new Date().toISOString(),
    messages,
  }
}
