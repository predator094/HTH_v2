import type { ConversationExport } from './schema'

// Set this to your deployed H2H backend root (no trailing slash)
const H2H_BASE = 'https://myobu.pred8ar.in'

// Unambiguous alphanumeric chars — mirrors backend generation
const PC_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generatePasscode(): string {
  const buf = new Uint8Array(6)
  crypto.getRandomValues(buf)
  return Array.from(buf, b => PC_CHARS[b % PC_CHARS.length]).join('')
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${H2H_BASE}${path}`, init)
  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }))
    const msg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
    throw new ApiError(res.status, msg)
  }
  return res
}

export interface PushResult {
  passcode: string
  shareId: string
  expiresAt: string
}

export async function pushConversation(
  conv: ConversationExport,
  opts: { expiresIn?: number; oneTime?: boolean } = {},
): Promise<PushResult> {
  const passcode = generatePasscode()
  const content = JSON.stringify(conv)

  const res = await apiFetch('/api/shares/text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content,
      expires_in: opts.expiresIn ?? 3600,  // 1 hour default
      passcode,
      one_time: opts.oneTime ?? false,
    }),
  })

  const data: { share_id: string; expires_at: string } = await res.json()
  return { passcode, shareId: data.share_id, expiresAt: data.expires_at }
}

export async function pullConversation(passcode: string): Promise<ConversationExport> {
  const code = passcode.trim().toUpperCase()

  const lookup: { share_id: string } = await apiFetch(
    `/api/shares/by-passcode/${encodeURIComponent(code)}`,
  ).then(r => r.json())

  const content: { content: string } = await apiFetch(
    `/api/shares/${lookup.share_id}/text`,
    { headers: { 'X-Passcode': code } },
  ).then(r => r.json())

  return JSON.parse(content.content) as ConversationExport
}
