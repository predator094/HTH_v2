'use client'

import { useCallback, useEffect, useState } from 'react'
import { ApiError, getDownloadUrl, type FileMetaOut } from '@/lib/api'

// ── Theme (time of day) ──────────────────────────────────────────────────────
export type Theme = 'day' | 'dusk' | 'night'
export const THEME_SEQ: Theme[] = ['day', 'dusk', 'night']

/** Reads/writes <html data-theme>, persisted so the share page matches too. */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>('day')
  useEffect(() => {
    const t = document.documentElement.dataset.theme as Theme | undefined
    if (t && THEME_SEQ.includes(t)) setThemeState(t)
  }, [])
  const setTheme = useCallback((t: Theme) => {
    document.documentElement.dataset.theme = t
    try { localStorage.setItem('myobu-theme', t) } catch { /* private mode */ }
    setThemeState(t)
  }, [])
  const cycle = useCallback(() => {
    setTheme(THEME_SEQ[(THEME_SEQ.indexOf(theme) + 1) % THEME_SEQ.length])
  }, [theme, setTheme])
  return { theme, setTheme, cycle }
}

// ── Downloads with progress ─────────────────────────────────────────────────
export function useDownloader(shareId: string, passcode?: string) {
  const [activeId, setActiveId] = useState<number | null>(null)
  const [pct, setPct] = useState(0)
  const [error, setError] = useState('')

  const download = useCallback(async (file: FileMetaOut) => {
    setActiveId(file.file_id); setPct(0); setError('')
    try {
      const url = await getDownloadUrl(shareId, file.file_id, passcode)
      const resp = await fetch(url)
      if (!resp.ok || !resp.body) throw new Error(`HTTP ${resp.status}`)
      const total = Number(resp.headers.get('content-length') || file.size || 0)
      const reader = resp.body.getReader()
      const chunks: BlobPart[] = []
      let received = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        received += value.length
        if (total) setPct(Math.min(100, Math.round(received / total * 100)))
      }
      const blob = new Blob(chunks, { type: file.mime || 'application/octet-stream' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = file.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    } catch {
      setError(`Couldn't download “${file.name}”. Check your connection and try again — if it keeps failing, the delivery may have expired.`)
    } finally {
      setActiveId(null); setPct(0)
    }
  }, [shareId, passcode])

  return { download, activeId, pct, error }
}

// ── Errors → plain language with a next step ───────────────────────────────
export function friendlyError(err: unknown, action: 'send' | 'lookup' | 'revoke'): string {
  if (err instanceof ApiError) {
    if (err.status === 429) return 'Myobu needs a breather — too many tries in a short time. Wait a minute, then try again.'
    if (err.status === 413) return 'That’s more than Myobu can carry (100 MB per delivery). Remove some files and try again.'
    if (action === 'lookup' && (err.status === 404 || err.status === 401 || err.status === 403))
      return 'No delivery matches that code. Check it with the sender — codes and passphrases are case-sensitive, and deliveries fade after their expiry.'
    if (action === 'revoke' && (err.status === 401 || err.status === 403))
      return 'That recall token doesn’t match this delivery. Check you copied the whole token.'
    if (action === 'revoke' && err.status === 404)
      return 'No delivery found for that link or code — it may already have faded or been cancelled.'
    if (err.status === 423) return 'Too many wrong attempts on this delivery. It’s locked for a few minutes — try again shortly.'
    if (err.status >= 500) return 'Myobu tripped on something on our side. Please try again in a moment.'
    if (err.message) return err.message
  }
  return 'Couldn’t reach Myobu. Check your internet connection and try again.'
}

// ── Misc helpers ─────────────────────────────────────────────────────────────
export const canNativeShare = () => typeof navigator !== 'undefined' && typeof navigator.share === 'function'

export function saveTextFile(filename: string, body: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain' }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** True when focus is in a text-entry control (so global shortcuts stay out of the way). */
export function isTyping(el: Element | null) {
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable
}
