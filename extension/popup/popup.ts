import { pushConversation, pullConversation } from '../lib/api'
import type { ConversationExport } from '../lib/schema'

// ── helpers ───────────────────────────────────────────────────────────────────

function $(id: string) { return document.getElementById(id)! }
function show(id: string) { $(id).classList.remove('hidden') }
function hide(id: string) { $(id).classList.add('hidden') }
function setText(id: string, text: string) { $(id).textContent = text }
function setError(id: string, msg: string) { setText(id, msg); show(id) }

async function getActiveTab(): Promise<chrome.tabs.Tab | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  return tab ?? null
}

async function sendToContent<T>(tabId: number, msg: unknown): Promise<T> {
  try {
    return await chrome.tabs.sendMessage(tabId, msg)
  } catch {
    throw new Error('Open ChatGPT, Claude, or Gemini first, then click the extension.')
  }
}

// ── tab switching ─────────────────────────────────────────────────────────────

document.querySelectorAll<HTMLButtonElement>('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'))
    btn.classList.add('active')

    const target = btn.dataset.tab!
    ;['export', 'import'].forEach(p => {
      $(  `panel-${p}`).classList.toggle('hidden', p !== target)
    })
  })
})

// ── export flow ───────────────────────────────────────────────────────────────

$('btn-export').addEventListener('click', async () => {
  hide('export-result')
  hide('export-error')

  const btn = $('btn-export') as HTMLButtonElement
  btn.disabled = true
  btn.textContent = 'Exporting…'

  try {
    const tab = await getActiveTab()
    if (!tab?.id) throw new Error('No active tab found.')

    const res = await sendToContent<
      { ok: true; conv: ConversationExport } | { ok: false; error: string }
    >(tab.id, { type: 'SCRAPE' })

    if (!res.ok) throw new Error(res.error)

    const expiresIn = Number(($('expiry') as HTMLSelectElement).value)
    const oneTime   = ($('one-time') as HTMLInputElement).checked

    const { passcode } = await pushConversation(res.conv, { expiresIn, oneTime })

    setText('share-code', passcode)
    show('export-result')
  } catch (err) {
    setError('export-error', err instanceof Error ? err.message : 'Something went wrong.')
  } finally {
    btn.disabled = false
    btn.textContent = 'Export conversation'
  }
})

$('btn-copy').addEventListener('click', async () => {
  const code = $('share-code').textContent ?? ''
  await navigator.clipboard.writeText(code)
  const btn = $('btn-copy') as HTMLButtonElement
  btn.textContent = 'Copied ✓'
  setTimeout(() => { btn.textContent = 'Copy code' }, 2000)
})

// ── import flow ───────────────────────────────────────────────────────────────

$('import-code').addEventListener('input', e => {
  const input = e.target as HTMLInputElement
  input.value = input.value.toUpperCase().replace(/[^A-Z2-9]/g, '')
})

$('btn-import').addEventListener('click', async () => {
  hide('import-error')
  hide('import-success')

  const code = ($('import-code') as HTMLInputElement).value.trim()
  if (code.length !== 6) {
    setError('import-error', 'Enter the full 6-character code.')
    return
  }

  const btn = $('btn-import') as HTMLButtonElement
  btn.disabled = true
  btn.textContent = 'Loading…'

  try {
    const conv = await pullConversation(code)

    const tab = await getActiveTab()
    if (!tab?.id) throw new Error('No active tab found.')

    const res = await sendToContent<{ ok: boolean; error?: string }>(
      tab.id, { type: 'INJECT', conv },
    )

    if (!res.ok) throw new Error(res.error)

    show('import-success')
  } catch (err) {
    setError('import-error', err instanceof Error ? err.message : 'Something went wrong.')
  } finally {
    btn.disabled = false
    btn.textContent = 'Load conversation'
  }
})
