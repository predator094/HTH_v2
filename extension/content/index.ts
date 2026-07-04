import { scrape as scrapeGPT }    from './scrapers/chatgpt'
import { scrape as scrapeClaude } from './scrapers/claude'
import { scrape as scrapeGemini } from './scrapers/gemini'
import { toContinuationPrompt }   from '../lib/schema'
import type { ConversationExport } from '../lib/schema'

type ScrapeResponse = { ok: true; conv: ConversationExport } | { ok: false; error: string }
type InjectResponse = { ok: true } | { ok: false; error: string }

function detectPlatform() {
  const h = location.hostname
  if (h.includes('chatgpt.com') || h.includes('chat.openai.com')) return 'chatgpt'
  if (h.includes('claude.ai'))   return 'claude'
  if (h.includes('gemini.google.com')) return 'gemini'
  return 'unknown'
}

function scrapeForPlatform(): ConversationExport | null {
  switch (detectPlatform()) {
    case 'chatgpt': return scrapeGPT()
    case 'claude':  return scrapeClaude()
    case 'gemini':  return scrapeGemini()
    default:        return null
  }
}

// Find the active text input on the current AI platform and inject text into it
function injectText(text: string): boolean {
  const selectors = [
    'textarea#prompt-textarea',          // ChatGPT
    'div[contenteditable="true"]',       // Claude / Gemini (rich text)
    'textarea[placeholder]',             // generic fallback
  ]

  for (const sel of selectors) {
    const el = document.querySelector<HTMLElement>(sel)
    if (!el) continue

    el.focus()

    if (el instanceof HTMLTextAreaElement) {
      const nativeSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
      nativeSetter?.call(el, text)
    } else {
      // contenteditable — use execCommand so React/Vue state picks it up
      document.execCommand('selectAll', false)
      document.execCommand('insertText', false, text)
    }

    el.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }

  return false
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'SCRAPE') {
    const conv = scrapeForPlatform()
    if (!conv) {
      sendResponse({ ok: false, error: 'No conversation found on this page.' } satisfies ScrapeResponse)
    } else {
      sendResponse({ ok: true, conv } satisfies ScrapeResponse)
    }
    return true
  }

  if (msg.type === 'INJECT') {
    const conv = msg.conv as ConversationExport
    const text = toContinuationPrompt(conv)
    const injected = injectText(text)
    if (!injected) {
      sendResponse({ ok: false, error: 'Could not find a text input on this page.' } satisfies InjectResponse)
    } else {
      sendResponse({ ok: true } satisfies InjectResponse)
    }
    return true
  }
})
