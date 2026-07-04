import type { ConversationExport, ConversationMessage } from '../../lib/schema'

// ChatGPT's DOM changes frequently. Try selectors from most to least specific.
const TURN_SELECTORS = [
  '[data-message-author-role]',                // current — attribute on any element
  'article[data-message-author-role]',         // older article-based layout
  '[data-testid^="conversation-turn-"]',       // testid-based turns
]

const TEXT_SELECTORS = [
  '.whitespace-pre-wrap',
  '[data-message-text-content]',
  '.markdown',
  '.prose',
]

function findTurns(): { el: HTMLElement; role: ConversationMessage['role'] }[] {
  for (const sel of TURN_SELECTORS) {
    const els = Array.from(document.querySelectorAll<HTMLElement>(sel))
    if (els.length === 0) continue

    return els.flatMap(el => {
      const raw = el.getAttribute('data-message-author-role')
        ?? el.closest('[data-message-author-role]')?.getAttribute('data-message-author-role')
      if (!raw) return []
      const role: ConversationMessage['role'] =
        raw === 'user' ? 'user' : raw === 'assistant' ? 'assistant' : 'system'
      return [{ el, role }]
    })
  }
  return []
}

function extractText(el: HTMLElement): string {
  for (const sel of TEXT_SELECTORS) {
    const found = el.querySelector<HTMLElement>(sel)
    if (found?.textContent?.trim()) return found.textContent.trim()
  }
  return el.textContent?.trim() ?? ''
}

export function scrape(): ConversationExport | null {
  const turns = findTurns()
  if (turns.length === 0) return null

  const messages: ConversationMessage[] = turns.flatMap(({ el, role }) => {
    const content = extractText(el)
    if (!content) return []
    return [{ role, content }]
  })

  if (messages.length === 0) return null

  const title = document.title.replace(/\s*[-–|]?\s*ChatGPT\s*$/, '').trim() || null

  return {
    version: '1',
    platform: 'chatgpt',
    title,
    created_at: new Date().toISOString(),
    exported_at: new Date().toISOString(),
    messages,
  }
}
