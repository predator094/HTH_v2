// AES-GCM local encryption — the raw AES key travels with the share code,
// so the H2H server only ever sees ciphertext it cannot read.
//
// Share code format:  {6-char H2H passcode}-{base64url AES key}
// Example:            AB3K7Z-aGVsbG93b3JsZA...

const ALG = { name: 'AES-GCM', length: 256 } as const

// Work in ArrayBuffer throughout to avoid Uint8Array<ArrayBufferLike>
// vs BufferSource incompatibility in TypeScript 5.x strict mode.

function toB64url(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function fromB64url(s: string): ArrayBuffer {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(b64)
  const buf = new ArrayBuffer(binary.length)
  const view = new Uint8Array(buf)
  for (let i = 0; i < binary.length; i++) view[i] = binary.charCodeAt(i)
  return buf
}

export async function encrypt(plaintext: string): Promise<{ ciphertext: string; keyB64: string }> {
  const key = await crypto.subtle.generateKey(ALG, true, ['encrypt', 'decrypt'])

  const ivBuf = new ArrayBuffer(12)
  crypto.getRandomValues(new Uint8Array(ivBuf))

  // Copy TextEncoder output into a plain ArrayBuffer so TS accepts it as BufferSource
  const encoded = new TextEncoder().encode(plaintext)
  const plainBuf = new ArrayBuffer(encoded.byteLength)
  new Uint8Array(plainBuf).set(encoded)

  const cipherbuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ivBuf }, key, plainBuf)
  const keyBuf    = await crypto.subtle.exportKey('raw', key)

  // Prepend IV to ciphertext
  const combined = new ArrayBuffer(12 + cipherbuf.byteLength)
  const out = new Uint8Array(combined)
  out.set(new Uint8Array(ivBuf), 0)
  out.set(new Uint8Array(cipherbuf), 12)

  return { ciphertext: toB64url(combined), keyB64: toB64url(keyBuf) }
}

export async function decrypt(ciphertext: string, keyB64: string): Promise<string> {
  const combined = fromB64url(ciphertext)
  const iv   = combined.slice(0, 12)   // ArrayBuffer.slice → ArrayBuffer ✓
  const data = combined.slice(12)

  const key      = await crypto.subtle.importKey('raw', fromB64url(keyB64), ALG, false, ['decrypt'])
  const plainbuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)

  return new TextDecoder().decode(plainbuf)
}

export function buildShareCode(passcode: string, keyB64: string): string {
  return `${passcode}-${keyB64}`
}

export function parseShareCode(code: string): { passcode: string; keyB64: string } | null {
  const idx = code.indexOf('-')
  if (idx !== 6) return null
  return { passcode: code.slice(0, 6), keyB64: code.slice(7) }
}
