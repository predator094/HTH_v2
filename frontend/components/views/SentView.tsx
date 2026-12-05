'use client'

import { useEffect, useState } from 'react'
import { formatExpiry, type ShareResult } from '@/lib/api'
import { canNativeShare, saveTextFile } from '@/lib/client'
import { Button, ButtonLink, CopyButton, Heading, Lede, StatusPill } from '../ui'

export default function SentView({ result, usedPassphrase, onReset }: {
  result: ShareResult; usedPassphrase: boolean; onReset: () => void
}) {
  const [tokenSaved, setTokenSaved] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [shareable, setShareable] = useState(false)
  useEffect(() => setShareable(canNativeShare()), [])

  // The recall token is shown only once: warn before the tab closes until it's saved.
  useEffect(() => {
    if (tokenSaved) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [tokenSaved])

  const what = usedPassphrase ? 'passphrase' : 'code'
  const expires = formatExpiry(result.expiresAt)

  const saveReceipt = () => {
    saveTextFile(`myobu-delivery-${result.shareId}.txt`, [
      'Myobu delivery',
      '',
      `Link:          ${result.shareUrl}`,
      `${usedPassphrase ? 'Passphrase' : 'Code'}:${usedPassphrase ? '    ' : '          '}${result.passcode}`,
      `Fades:         ${expires}`,
      '',
      `Recall token:  ${result.deleteToken}`,
      'Keep the recall token private. With it you can cancel this delivery early:',
      'open Myobu → Receive → Cancel a delivery.',
    ].join('\n'))
    setTokenSaved(true)
  }

  const share = async () => {
    try {
      await navigator.share({
        title: 'Myobu delivery',
        text: `Collect it on Myobu with ${what} ${result.passcode}`,
        url: result.shareUrl,
      })
    } catch { /* user cancelled */ }
  }

  return (
    <div className="animate-viewin p-[30px] max-sm:px-5 short:py-5">
      <StatusPill>Delivered · fades {expires}</StatusPill>
      <Heading>Myobu&apos;s waiting at the other end.</Heading>
      <Lede>
        Give the recipient this {what}. They open Myobu, choose <b className="font-semibold text-ink">Receive</b>, and type it in — or just send them the link.
      </Lede>

      {/* code / passphrase — primary */}
      <div className="mb-[18px] rounded-[18px] border-2 border-moss-400/35 bg-gradient-to-br from-moss-400/[.13] to-gold-400/[.16] px-[18px] py-5 text-center [animation:h2h-reveal_.55s_ease_both]">
        <div className="mb-2.5 text-[11px] font-bold uppercase tracking-[2px] text-soft">
          {usedPassphrase ? 'Your passphrase' : 'Your access code'}
        </div>
        <code
          className={'block break-all font-display font-bold text-ink [animation:h2h-pulse_2.2s_ease-in-out_3] ' +
            (usedPassphrase ? 'text-xl tracking-[1px]' : 'text-[38px] tracking-[10px] max-sm:text-[32px] max-sm:tracking-[7px]')}
        >
          {result.passcode}
        </code>
        <div className="mt-3 flex justify-center gap-2">
          <CopyButton value={result.passcode} variant="soft" size="sm" label={`Copy ${what}`} />
          {shareable && (
            <Button variant="soft" size="sm" onClick={share}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Share…
            </Button>
          )}
        </div>
      </div>

      {/* direct link — secondary */}
      <p className="mb-[7px] text-[11.5px] uppercase tracking-[1px] text-soft">Or share the direct link</p>
      <div className="mb-[18px] flex items-center gap-2 rounded-[14px] bg-[var(--chip)] py-1.5 pl-[15px] pr-1.5">
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink" title={result.shareUrl}>{result.shareUrl}</span>
        <CopyButton value={result.shareUrl} size="sm" variant="soft" label="Copy link" />
      </div>

      {/* recall token */}
      <div className="mb-5 rounded-2xl border-[1.5px] border-dashed border-ember-500/40 bg-gradient-to-br from-ember-400/10 to-gold-400/[.12] px-4 py-3.5 [animation:h2h-reveal_.7s_.15s_ease_both]">
        <div className="mb-1 flex items-center gap-[7px] text-[11px] font-bold uppercase tracking-[1px] text-ember-ink">
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M12 2l2.5 5 5.5.8-4 3.9.9 5.5L12 20l-4.9 2.6.9-5.5-4-3.9 5.5-.8L12 2z" fill="#caa86a" /></svg>
          Recall token — for you, not the recipient
        </div>
        <p className="mb-2 text-xs leading-snug text-soft">
          Lets you cancel this delivery before it fades. It&apos;s shown <b className="text-ink">only once</b> — save it now.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 break-all font-display text-lg font-semibold tracking-[2px] text-ember-ink">{result.deleteToken}</code>
          <CopyButton value={result.deleteToken} size="sm" label="Copy" onCopied={() => setTokenSaved(true)} />
          <Button size="sm" variant="ghost" onClick={saveReceipt}>Save .txt</Button>
        </div>
        {tokenSaved && <p className="mt-2 text-xs font-semibold text-moss-ink" role="status">✓ Saved — you&apos;re all set.</p>}
      </div>

      {confirmLeave ? (
        <div role="alertdialog" aria-labelledby="leave-q" className="rounded-2xl border-[1.5px] border-ember-500/40 bg-ember-400/10 p-4 text-center">
          <p id="leave-q" className="mb-3 text-sm font-semibold text-ink">
            You haven&apos;t saved your recall token. Without it you can&apos;t cancel this delivery early.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="sm" onClick={saveReceipt}>Save it first</Button>
            <Button size="sm" variant="ghost" onClick={onReset}>Send another anyway</Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2.5">
          <ButtonLink href={result.shareUrl} target="_blank" rel="noreferrer" block className="flex-1">
            Preview <span aria-hidden="true">→</span>
          </ButtonLink>
          <Button variant="ghost" className="shrink-0" onClick={() => (tokenSaved ? onReset() : setConfirmLeave(true))}>
            Send another
          </Button>
        </div>
      )}
    </div>
  )
}
