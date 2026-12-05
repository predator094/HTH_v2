'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ShareResult } from '@/lib/api'
import AppShell from '@/components/AppShell'
import Fox, { useMascot } from '@/components/Fox'
import { Button, Icon, Tabs } from '@/components/ui'
import SendView from '@/components/views/SendView'
import SentView from '@/components/views/SentView'
import ReceiveView, { type Received } from '@/components/views/ReceiveView'
import Delivery from '@/components/views/Delivery'

type Screen =
  | { kind: 'home' }
  | { kind: 'sent'; result: ShareResult; usedPassphrase: boolean }
  | { kind: 'received'; data: Received }

export default function HomePage() {
  const [screen, setScreen] = useState<Screen>({ kind: 'home' })
  const [mode, setMode] = useState<'send' | 'receive'>('send')
  const { mascot, setMascot, flash } = useMascot(screen.kind === 'home')
  const cardTop = useRef<HTMLDivElement>(null)

  // move focus to the new screen's top so keyboard / screen-reader users follow along
  useEffect(() => {
    if (screen.kind !== 'home') cardTop.current?.focus()
  }, [screen.kind])

  const onSent = useCallback((result: ShareResult, usedPassphrase: boolean) => {
    setScreen({ kind: 'sent', result, usedPassphrase })
    flash('success', 2600)
  }, [flash])

  const onReceived = useCallback((data: Received) => {
    setScreen({ kind: 'received', data })
    flash('arrived', 2600)
  }, [flash])

  const reset = useCallback(() => {
    setScreen({ kind: 'home' }); setMode('send'); setMascot('idle')
  }, [setMascot])

  return (
    <AppShell
      align="end"
      mascot={<Fox mascot={mascot} setMascot={setMascot} />}
    >
      <div ref={cardTop} tabIndex={-1} className="outline-none">
        {screen.kind === 'home' && (
          <>
            <div className="px-[30px] pt-6 max-sm:px-5 short:pt-4">
              <Tabs
                idBase="mode" label="Send or receive" value={mode} onChange={setMode} variant="pill"
                items={[
                  { value: 'send', label: <><Icon name="send" /> Send</> },
                  { value: 'receive', label: <><Icon name="receive" /> Receive</> },
                ]}
              />
            </div>
            <div role="tabpanel" id="mode-panel" aria-labelledby={`mode-tab-${mode}`}>
              {/* Send stays mounted so picked files survive a peek at Receive */}
              <div hidden={mode !== 'send'}>
                <SendView active={mode === 'send'} setMascot={setMascot} onSent={onSent} />
              </div>
              {mode === 'receive' && <ReceiveView setMascot={setMascot} flash={flash} onReceived={onReceived} />}
            </div>
          </>
        )}

        {screen.kind === 'sent' && (
          <SentView result={screen.result} usedPassphrase={screen.usedPassphrase} onReset={reset} />
        )}

        {screen.kind === 'received' && (
          <Delivery
            meta={screen.data.meta} shareId={screen.data.shareId} passcode={screen.data.code} content={screen.data.content}
            footer={<Button variant="link" size="sm" className="mt-5" onClick={reset}>← Back to home</Button>}
          />
        )}
      </div>
    </AppShell>
  )
}
