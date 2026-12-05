'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { uploadShare, createTextShare, formatBytes, type ShareResult } from '@/lib/api'
import { friendlyError, isTyping } from '@/lib/client'
import { Button, ErrorText, FileRow, Heading, Kbd, Lede, ProgressBar, TabPanel, Tabs, TextArea, TextField, cx } from '../ui'
import type { Mascot } from '../Fox'

type Tab    = 'files' | 'text'
type Expiry = '1h' | '1d' | '7d'
const EXPIRY: Record<Expiry, number> = { '1h': 3600, '1d': 86400, '7d': 604800 }
const MAX_BYTES = 100 * 1024 * 1024 // matches backend max_upload_bytes

export default function SendView({ active = true, setMascot, onSent }: {
  active?: boolean
  setMascot: (m: Mascot) => void
  onSent: (r: ShareResult, usedPassphrase: boolean) => void
}) {
  const [tab, setTab]         = useState<Tab>('files')
  const [files, setFiles]     = useState<File[]>([])
  const [text, setText]       = useState('')
  const [expiry, setExpiry]   = useState<Expiry>('1d')
  const [usePass, setUsePass] = useState(false)
  const [pass, setPass]       = useState('')
  const [sending, setSending] = useState(false)
  const [pct, setPct]         = useState(0)
  const [error, setError]     = useState('')
  const [drag, setDrag]       = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const passInput = useRef<HTMLInputElement>(null)

  const totalBytes = files.reduce((n, f) => n + f.size, 0)
  const tooBig = totalBytes > MAX_BYTES
  const passTooShort = usePass && pass.trim().length > 0 && pass.trim().length < 6
  const canSend = !sending && !tooBig && !passTooShort &&
    ((tab === 'files' && files.length > 0) || (tab === 'text' && text.trim().length > 0))

  const addFiles = useCallback((list: FileList | File[] | null) => {
    if (!list) return
    const arr = Array.from(list)
    if (arr.length) { setFiles(prev => [...prev, ...arr]); setError('') }
  }, [])

  const send = useCallback(async () => {
    if (!canSend) return
    setError(''); setSending(true); setPct(0); setMascot('carrying')
    const customPass = usePass && pass.trim() ? pass.trim() : undefined
    try {
      let r: ShareResult
      if (tab === 'files') {
        // overall progress weighted by file size, so multi-file uploads move smoothly
        const done = files.map(() => 0)
        const total = totalBytes || 1
        r = await uploadShare(files, { expiresIn: EXPIRY[expiry], oneTime: false, passcode: customPass }, (i, frac) => {
          done[i] = frac * files[i].size
          setPct(Math.round(done.reduce((a, b) => a + b, 0) / total * 100))
        })
      } else {
        r = await createTextShare(text, { expiresIn: EXPIRY[expiry], oneTime: false, passcode: customPass })
      }
      onSent(r, !!customPass)
    } catch (err) {
      setError(friendlyError(err, 'send'))
      setSending(false); setMascot('wrong')
      setTimeout(() => setMascot('idle'), 1200)
    }
  }, [canSend, usePass, pass, tab, files, totalBytes, expiry, text, onSent, setMascot])

  // Ctrl/⌘+Enter sends; pasting a file or text anywhere on the page hands it to Myobu
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send() }
    }
    const onPaste = (e: ClipboardEvent) => {
      if (sending || isTyping(document.activeElement)) return
      const dt = e.clipboardData; if (!dt) return
      if (dt.files.length) { e.preventDefault(); setTab('files'); addFiles(dt.files); return }
      const t = dt.getData('text')
      if (t) { e.preventDefault(); setTab('text'); setText(prev => prev ? prev + '\n' + t : t) }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('paste', onPaste)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('paste', onPaste) }
  }, [active, send, sending, addFiles])

  useEffect(() => { if (usePass) passInput.current?.focus() }, [usePass])

  return (
    <div className="animate-viewin px-[30px] pb-7 pt-[30px] max-sm:px-5">
      <Heading className="text-[25px]">What should Myobu carry?</Heading>
      <Lede>Hand off files or a note. Myobu gives you a short code to pass on — no accounts, and it fades on its own.</Lede>

      <Tabs
        idBase="send" label="What to send" value={tab} onChange={v => { setTab(v); setError('') }} className="mb-[18px]"
        items={[{ value: 'files', label: 'Files' }, { value: 'text', label: 'Text' }]}
      />

      <TabPanel idBase="send" active={tab}>
        {tab === 'files' && (
          <>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              onDragOver={e => { e.preventDefault(); if (!drag) { setDrag(true); setMascot('ready') } }}
              onDragLeave={e => { e.preventDefault(); setDrag(false); setMascot('idle') }}
              onDrop={e => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); setMascot('idle') }}
              disabled={sending}
              className={cx(
                'flex w-full cursor-pointer flex-col items-center justify-center rounded-[18px] border-2 border-dashed px-[18px] py-[26px] text-center transition-all duration-200',
                drag ? 'scale-[1.01] border-ember-400 bg-ember-400/10' : 'border-moss-400/40 bg-moss-400/[.06] hover:border-moss-400/70',
              )}
            >
              <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" className="mb-2">
                <path d="M12 16V6m0 0l-4 4m4-4l4 4" stroke="#d98f54" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M5 19h14" stroke="#caa86a" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span className="font-display text-[15.5px] text-ink">{files.length ? 'Add another file' : 'Hand Myobu a file'}</span>
              <span className="mt-1 text-[12.5px] text-soft">
<span className="sm:hidden">Tap to choose files · up to 100 MB total</span>
                <span className="hidden sm:inline">Drop it here, click to browse, or paste <Kbd>Ctrl</Kbd>+<Kbd>V</Kbd> · up to 100 MB total</span>
              </span>
            </button>
            <input ref={fileInput} type="file" multiple className="hidden" tabIndex={-1} aria-hidden="true"
              onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
            {files.length > 0 && (
              <ul aria-label="Files to send" className="m-0 mt-2 flex flex-col gap-2 p-0">
                {files.map((f, i) => (
                  <FileRow key={`${f.name}-${i}`} name={f.name} size={formatBytes(f.size)} action={
                    <button
                      type="button"
                      onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}
                      disabled={sending}
                      aria-label={`Remove ${f.name}`}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-lg leading-none text-soft hover:bg-ember-400/15 hover:text-ember-ink"
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  } />
                ))}
              </ul>
            )}
            {files.length > 1 && (
              <p className={cx('mt-2 text-right text-xs', tooBig ? 'font-bold text-danger' : 'text-soft')}>
                {formatBytes(totalBytes)} of 100 MB
              </p>
            )}
            {tooBig && (
              <ErrorText className="mt-2">
                That&apos;s {formatBytes(totalBytes)} — Myobu can carry up to 100 MB per delivery. Remove a file or two, or split it into separate deliveries.
              </ErrorText>
            )}
          </>
        )}

        {tab === 'text' && (
          <TextArea
            label="Your note" hideLabel
            value={text} onChange={e => setText(e.target.value)}
            placeholder="Write or paste the note Myobu should deliver…"
            disabled={sending}
          />
        )}
      </TabPanel>

      {/* options */}
      <div className="mt-4 flex flex-wrap gap-2.5">
        <label className="flex flex-[1_1_150px] items-center gap-2 rounded-[13px] bg-moss-400/10 py-[5px] pl-[13px] pr-1.5">
          <span className="text-[13px] text-soft">Fades after</span>
          <select
            value={expiry} onChange={e => setExpiry(e.target.value as Expiry)} disabled={sending}
            className="flex-1 cursor-pointer rounded-md border-none bg-transparent py-1 font-body text-[13px] font-bold text-ink"
          >
            <option value="1h">1 hour</option>
            <option value="1d">1 day</option>
            <option value="7d">7 days</option>
          </select>
        </label>
        <button
          type="button"
          aria-pressed={usePass}
          onClick={() => { setUsePass(p => !p); setPass('') }}
          disabled={sending}
          className={cx(
            'flex flex-none cursor-pointer items-center gap-[7px] rounded-[13px] border-[1.5px] px-[13px] py-[7px] font-display text-[13px] font-semibold transition-all duration-200',
            usePass ? 'border-dusk-500/50 bg-dusk-500/[.12] text-ink' : 'border-line bg-parch text-soft hover:text-ink',
          )}
        >
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none">
            <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          {usePass ? 'Own passphrase: on' : 'Use my own passphrase'}
        </button>
      </div>
      {usePass && (
        <TextField
          ref={passInput}
          wrapperClassName="mt-2.5"
          label="Your passphrase" hideLabel
          value={pass} onChange={e => setPass(e.target.value)}
          placeholder="e.g. violet-fox-carries-the-moon"
          maxLength={100} disabled={sending} autoComplete="off" spellCheck={false}
          error={passTooShort ? 'Make it at least 6 characters so it’s hard to guess.' : undefined}
          hint="Instead of a random 6-letter code, the recipient types this phrase (exactly, case-sensitive) to collect. Leave blank to get a random code."
        />
      )}

      {sending && (
        <div className="mt-[18px]" aria-live="polite">
          <div className="mb-[7px] flex justify-between text-[13px]">
            <span className="font-display text-ink">Myobu&apos;s on the way…</span>
            <span className="font-bold text-ember-ink">{tab === 'files' ? `${pct}%` : ''}</span>
          </div>
          <ProgressBar value={tab === 'files' ? pct : 60} label="Upload progress" />
        </div>
      )}

      {error && <ErrorText className="mt-3">{error}</ErrorText>}

      {!sending && (
        <>
          <Button size="lg" block className="mt-[18px]" onClick={send} disabled={!canSend}>
            Send it off
          </Button>
          <p className="mt-2 hidden text-center text-[11.5px] text-soft sm:block">
            or press <Kbd>Ctrl</Kbd>+<Kbd>Enter</Kbd>
          </p>
        </>
      )}
    </div>
  )
}
