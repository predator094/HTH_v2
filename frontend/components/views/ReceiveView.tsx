'use client'

import { useState, type FormEvent } from 'react'
import { ApiError, deleteShare, getShareMeta, getTextContent, lookupShareByPasscode, type ShareMeta } from '@/lib/api'
import { friendlyError } from '@/lib/client'
import { Button, ErrorText, Heading, Lede, TabPanel, Tabs, TextField } from '../ui'
import type { Mascot } from '../Fox'

export interface Received { meta: ShareMeta; shareId: string; code: string; content: string | null }

/** Codes are case-sensitive; auto codes are 6 uppercase chars. Try what was typed, then the normalised code. */
function codeCandidates(raw: string) {
  const typed = raw.trim()
  const compact = typed.replace(/[\s-]/g, '').toUpperCase()
  return /^[A-Z2-9]{6}$/.test(compact) && compact !== typed ? [typed, compact] : [typed]
}

async function lookup(raw: string) {
  let lastErr: unknown
  for (const code of codeCandidates(raw)) {
    try {
      const { share_id } = await lookupShareByPasscode(code)
      return { shareId: share_id, code }
    } catch (e) {
      lastErr = e
      if (!(e instanceof ApiError && e.status === 404)) break
    }
  }
  throw lastErr
}

export default function ReceiveView({ setMascot, flash, onReceived }: {
  setMascot: (m: Mascot) => void
  flash: (m: Mascot, ms: number) => void
  onReceived: (r: Received) => void
}) {
  const [tab, setTab] = useState<'collect' | 'cancel'>('collect')

  // collect
  const [code, setCode] = useState('')
  const [codeErr, setCodeErr] = useState('')
  const [busy, setBusy] = useState(false)

  // cancel
  const [ref, setRef] = useState('')
  const [token, setToken] = useState('')
  const [cancelErr, setCancelErr] = useState('')
  const [cancelBusy, setCancelBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [cancelled, setCancelled] = useState(false)

  const collect = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!code.trim()) { setCodeErr('Type the code or passphrase the sender gave you.'); return }
    setCodeErr(''); setBusy(true); setMascot('carrying')
    try {
      const { shareId, code: used } = await lookup(code)
      const meta = await getShareMeta(shareId, used)
      const content = meta.type === 'text' ? await getTextContent(shareId, used) : null
      onReceived({ meta, shareId, code: used, content })
    } catch (err) {
      setCodeErr(friendlyError(err, 'lookup'))
      flash('sad', 2400)
    } finally {
      setBusy(false)
    }
  }

  const requestCancel = (e?: FormEvent) => {
    e?.preventDefault()
    if (!ref.trim()) { setCancelErr('Paste the share link, or type its code or passphrase.'); return }
    if (!token.trim()) { setCancelErr('Paste the recall token you saved when you sent it.'); return }
    setCancelErr(''); setConfirming(true)
  }

  const doCancel = async () => {
    setConfirming(false); setCancelBusy(true); setMascot('carrying')
    try {
      const linkMatch = ref.trim().match(/\/s\/([^/?#\s]+)/)
      const shareId = linkMatch ? linkMatch[1] : (await lookup(ref)).shareId
      await deleteShare(shareId, token.trim())
      setCancelled(true); flash('success', 2600)
    } catch (err) {
      setCancelErr(friendlyError(err, 'revoke'))
      flash('wrong', 1200)
    } finally {
      setCancelBusy(false)
    }
  }

  return (
    <div className="animate-viewin px-[30px] pb-7 pt-5 max-sm:px-5 short:pb-5 short:pt-3">
      <Tabs
        idBase="rx" label="Receive options" value={tab} className="mb-[22px]" size="sm"
        onChange={v => { setTab(v); setCodeErr(''); setCancelErr(''); setConfirming(false) }}
        items={[{ value: 'collect', label: '↓ Collect' }, { value: 'cancel', label: 'Cancel a delivery', tone: 'danger' }]}
      />

      <TabPanel idBase="rx" active={tab}>
        {tab === 'collect' && (
          <form onSubmit={collect} noValidate>
            <Heading className="text-[23px]">Have a code?</Heading>
            <Lede>Type the 6-character code or the passphrase the sender gave you. No link needed.</Lede>
            <div className="flex items-start gap-2.5">
              <TextField
                label="Code or passphrase" hideLabel wrapperClassName="flex-1"
                value={code} onChange={e => { setCode(e.target.value); setCodeErr('') }}
                maxLength={100} placeholder="e.g. K7QM2P" autoComplete="off" autoCapitalize="characters" spellCheck={false} autoFocus
                className="!py-3 text-center font-display !text-lg font-semibold tracking-[2px]"
                invalid={!!codeErr} aria-describedby={codeErr ? 'collect-err' : undefined}
              />
              <Button type="submit" busy={busy} className="shrink-0 !py-[14px]">
                {busy ? 'Looking…' : <>Collect <span aria-hidden="true">→</span></>}
              </Button>
            </div>
            {codeErr && <ErrorText id="collect-err" className="mt-3">{codeErr}</ErrorText>}
          </form>
        )}

        {tab === 'cancel' && (
          <>
            <Heading className="text-[23px]">Cancel a delivery</Heading>
            <Lede>Sent something by mistake? Delete it before it fades. You&apos;ll need the recall token you saved when you sent it.</Lede>

            {cancelled ? (
              <div role="status" className="rounded-2xl border-[1.5px] border-moss-400/30 bg-moss-400/[.12] px-4 py-7 text-center">
                <div aria-hidden="true" className="mb-2 text-[28px] text-moss-ink">✓</div>
                <p className="mb-1 font-display text-[17px] font-semibold text-moss-ink">Delivery cancelled</p>
                <p className="mb-[18px] text-[13px] leading-snug text-soft">It&apos;s been deleted. The link and code no longer work.</p>
                <Button variant="soft" size="sm" onClick={() => { setRef(''); setToken(''); setCancelled(false) }}>Cancel another</Button>
              </div>
            ) : (
              <form onSubmit={requestCancel} noValidate>
                <TextField
                  label="Share link or code" wrapperClassName="mb-3"
                  value={ref} onChange={e => { setRef(e.target.value); setCancelErr(''); setConfirming(false) }}
                  placeholder="Paste the link, or type the code / passphrase" autoComplete="off" spellCheck={false}
                />
                <TextField
                  label="Recall token" wrapperClassName="mb-4"
                  value={token} onChange={e => { setToken(e.target.value); setCancelErr(''); setConfirming(false) }}
                  placeholder="Paste your recall token" autoComplete="off" spellCheck={false}
                  hint="Shown once on the “Delivered” screen when you sent it (or in the .txt you saved)."
                />
                {cancelErr && <ErrorText className="mb-3.5">{cancelErr}</ErrorText>}
                {confirming ? (
                  <div role="alertdialog" aria-labelledby="cancel-q" className="rounded-2xl border-[1.5px] border-danger/40 bg-danger/10 p-4 text-center">
                    <p id="cancel-q" className="mb-3 text-sm font-semibold text-ink">
                      This permanently deletes the delivery for everyone. It can&apos;t be undone.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button size="sm" variant="danger" onClick={doCancel} autoFocus>Yes, delete it</Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
                    </div>
                  </div>
                ) : (
                  <Button type="submit" variant="danger" block busy={cancelBusy}>
                    {cancelBusy ? 'Cancelling…' : 'Cancel this delivery'}
                  </Button>
                )}
              </form>
            )}
          </>
        )}
      </TabPanel>
    </div>
  )
}
