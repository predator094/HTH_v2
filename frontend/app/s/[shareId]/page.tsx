'use client'

import { use, useEffect, useState, type FormEvent } from 'react'
import { ApiError, formatExpiry, getShareMeta, getTextContent, type ShareMeta } from '@/lib/api'
import AppShell from '@/components/AppShell'
import { ButtonLink, Button, ErrorText, Heading, Lede, Spinner, StatusPill, TextField } from '@/components/ui'
import Delivery from '@/components/views/Delivery'

type State =
  | { kind: 'loading' }
  | { kind: 'passcode'; error?: string; lockedUntil?: string; busy?: boolean }
  | { kind: 'ready'; meta: ShareMeta; passcode?: string; content: string | null }
  | { kind: 'not_found' }
  | { kind: 'error'; message: string }

export default function RetrievePage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = use(params)
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [passInput, setPassInput] = useState('')

  async function fetchMeta(passcode?: string) {
    try {
      const meta = await getShareMeta(shareId, passcode)
      const content = meta.type === 'text' ? await getTextContent(shareId, passcode) : null
      setState({ kind: 'ready', meta, passcode, content })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401 || err.status === 403) {
          setState({ kind: 'passcode', error: passcode ? 'That doesn’t unlock it. Check with the sender — codes and passphrases are case-sensitive.' : undefined })
          return
        }
        if (err.status === 423) {
          const d = err.detail as { locked_until?: string }
          setState({ kind: 'passcode', lockedUntil: d?.locked_until })
          return
        }
        if (err.status === 404 || err.status === 410) { setState({ kind: 'not_found' }); return }
      }
      setState({ kind: 'error', message: 'Myobu couldn’t fetch this delivery. Check your connection and try again.' })
    }
  }

  useEffect(() => {
    const stored = sessionStorage.getItem(`h2h_code_${shareId}`)
    if (stored) {
      sessionStorage.removeItem(`h2h_code_${shareId}`)
      setPassInput(stored)
      fetchMeta(stored)
    } else {
      fetchMeta()
    }
  }, [shareId]) // eslint-disable-line react-hooks/exhaustive-deps

  function submitPass(e: FormEvent) {
    e.preventDefault()
    const v = passInput.trim()
    if (!v) { setState({ kind: 'passcode', error: 'Type the code or passphrase the sender gave you.' }); return }
    setState(s => (s.kind === 'passcode' ? { ...s, busy: true } : s))
    fetchMeta(v)
  }

  return (
    <AppShell>
      {state.kind === 'loading' && (
        <div className="px-[30px] py-12"><Spinner label="Myobu is fetching your delivery…" /></div>
      )}

      {state.kind === 'not_found' && (
        <div className="animate-viewin px-[30px] py-9 text-center">
          <Heading className="mb-2 text-[23px]">The trail&apos;s gone cold.</Heading>
          <Lede className="mx-auto mb-[22px] max-w-[320px]">
            This delivery has faded, was cancelled, or the link is incomplete. Ask the sender for a fresh one.
          </Lede>
          <ButtonLink href="/">Send something new</ButtonLink>
        </div>
      )}

      {state.kind === 'error' && (
        <div className="animate-viewin p-[30px]">
          <ErrorText className="mb-4">{state.message}</ErrorText>
          <div className="flex gap-2">
            <Button size="sm" variant="moss" onClick={() => { setState({ kind: 'loading' }); fetchMeta(passInput.trim() || undefined) }}>Try again</Button>
            <ButtonLink href="/" size="sm" variant="ghost">Go home</ButtonLink>
          </div>
        </div>
      )}

      {state.kind === 'passcode' && (
        <form onSubmit={submitPass} noValidate className="animate-viewin p-[30px] max-sm:px-5">
          <StatusPill tone="gold">Locked delivery</StatusPill>
          <Heading className="text-[23px]">Myobu&apos;s holding it close.</Heading>
          <Lede>This delivery is locked. Type the 6-character code or the passphrase the sender gave you.</Lede>
          <TextField
            label="Code or passphrase" hideLabel
            value={passInput}
            onChange={e => setPassInput(e.target.value)}
            placeholder="e.g. K7QM2P" maxLength={100} autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false}
            className="!py-[13px] text-center font-display !text-xl font-semibold tracking-[3px]"
            error={state.error}
          />
          {state.lockedUntil && (
            <ErrorText className="mt-2.5">Too many wrong attempts. Try again after {formatExpiry(state.lockedUntil)}.</ErrorText>
          )}
          <Button type="submit" variant="moss" size="lg" block className="mt-[18px]" busy={state.busy} disabled={!!state.lockedUntil}>
            {state.busy ? 'Unlocking…' : 'Unlock'}
          </Button>
        </form>
      )}

      {state.kind === 'ready' && (
        <Delivery
          meta={state.meta} shareId={shareId} passcode={state.passcode} content={state.content}
          footer={<a href="/" className="mt-5 inline-block text-[13px] text-soft no-underline hover:underline">← Send something of your own</a>}
        />
      )}
    </AppShell>
  )
}
