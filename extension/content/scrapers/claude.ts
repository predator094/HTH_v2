import type { ConversationExport, ConversationMessage } from '../../lib/schema'

// Claude.ai DOM changes frequently. Each strategy tries a different selector pair.
const STRATEGIES: Array<{ user: string; assistant: string }> = [
  { user: '[class*="font-user-message"]',   assistant: '[class*="msg-assistant"]' },  // current (2025+)
  { user: '[data-testid="human-turn"]',     assistant: '[data-testid="assistant-turn"]' },
  { user: '.human-turn',                    assistant: '.assistant-turn' },
  { user: '[data-is-human-turn="true"]',    assistant: '[data-is-human-turn="false"]' },
]

// Fallback: find ALL message blocks and infer role by alternating order.
const GENERIC_TURN_SEL = [
  '.font-claude-message',
  '[class*="ConversationItem"]',
  '[class*="message-block"]',
]

type Tagged = { el: HTMLElement; role: ConversationMessage['role'] }

function byOrder(a: Tagged, b: Tagged) {
  const pos = a.el.compareDocumentPosition(b.el)
  return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
}

function scrapeWithStrategy(userSel: string, assistantSel: string): Tagged[] | null {
  const users     = Array.from(document.querySelectorAll<HTMLElement>(userSel))
  const assistants = Array.from(document.querySelectorAll<HTMLElement>(assistantSel))
  if (users.length === 0 && assistants.length === 0) return null
  return [
    ...users.map(el => ({ el, role: 'user' as const })),
    ...assistants.map(el => ({ el, role: 'assistant' as const })),
  ].sort(byOrder)
}

function scrapeGeneric(): Tagged[] | null {
  for (const sel of GENERIC_TURN_SEL) {
    const els = Array.from(document.querySelectorAll<HTMLElement>(sel))
    if (els.length < 2) continue
    // Alternate user/assistant starting with user
    return els.map((el, i) => ({
      el,
      role: (i % 2 === 0 ? 'user' : 'assistant') as ConversationMessage['role'],
    }))
  }
  return null
}

export function scrape(): ConversationExport | null {
  let tagged: Tagged[] | null = null

  for (const s of STRATEGIES) {
    tagged = scrapeWithStrategy(s.user, s.assistant)
    if (tagged) break
  }

  if (!tagged) tagged = scrapeGeneric()
  if (!tagged || tagged.length === 0) return null

  const messages: ConversationMessage[] = tagged.flatMap(({ el, role }) => {
    const content = (el.textContent ?? '').trim()
    if (!content) return []
    return [{ role, content }]
  })

  if (messages.length === 0) return null

  const title = document.title.replace(/\s*[-–|]?\s*Claude\s*$/, '').trim() || null

  return {
    version: '1',
    platform: 'claude',
    title,
    created_at: new Date().toISOString(),
    exported_at: new Date().toISOString(),
    messages,
  }
}
