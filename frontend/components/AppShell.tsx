'use client'

import type { ReactNode } from 'react'
import Scenery from './Scenery'
import { useTheme, type Theme } from '@/lib/client'

const THEME_META: Record<Theme, { icon: string; label: string; next: string }> = {
  day:   { icon: '☀️', label: 'Day',   next: 'dusk' },
  dusk:  { icon: '🌅', label: 'Dusk',  next: 'night' },
  night: { icon: '🌙', label: 'Night', next: 'day' },
}

/** Red paper ribbon hanging from the top edge, with a torii, beside the wordmark. */
function Logo() {
  return (
    <a href="/" className="-mt-3 flex items-start gap-3 rounded-xl no-underline sm:-mt-[22px] short:-mt-3" aria-label="Myobu — home">
      <div
        aria-hidden="true"
        className="flex h-[58px] w-11 items-end justify-center rounded-b-[13px] bg-[var(--accent)] pb-2.5 text-[#fff8ee] shadow-[3px_3px_0_var(--accent2),0_8px_16px_rgba(0,0,0,.22)] sm:h-[66px] sm:w-[50px]"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
          <path d="M2 4.5Q12 2.5 22 4.5V7H2Z" /><rect x="4" y="9" width="16" height="2.2" />
          <rect x="6" y="7" width="2.4" height="14" /><rect x="15.6" y="7" width="2.4" height="14" /><rect x="10.9" y="7" width="2.2" height="2" />
        </svg>
      </div>
      <div aria-hidden="true" className="pt-3 sm:pt-[22px] short:pt-3">
        <div className="font-display text-[22px] font-semibold leading-none tracking-[.3px] text-ink">Myobu</div>
        <div className="mt-1 text-[11px] uppercase tracking-[2.2px] text-soft">hand to hand</div>
      </div>
    </a>
  )
}

function ThemeToggle() {
  const { theme, cycle } = useTheme()
  const m = THEME_META[theme]
  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`Time of day: ${m.label}. Switch to ${m.next}`}
      className="pc-paper flex cursor-pointer items-center gap-2 rounded-[12px] border border-line px-3.5 py-2 font-display text-[13.5px] font-semibold text-ink shadow-[3px_3px_0_var(--paper2),0_6px_14px_-6px_rgba(0,0,0,.3)] transition-colors"
    >
      <span aria-hidden="true">{m.icon}</span>
      <span aria-hidden="true" className="hidden sm:inline">{m.label}</span>
    </button>
  )
}

/**
 * Page frame shared by the home and share pages: scenery backdrop, header,
 * an optional mascot slot, and the main card column.
 * `align="end"` puts the card on the right (leaving room for the fox).
 */
export default function AppShell({ children, mascot, footer, align = 'center' }: {
  children: ReactNode; mascot?: ReactNode; footer?: ReactNode; align?: 'center' | 'end'
}) {
  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip font-body text-ink">
      <a href="#main" className="sr-only z-50 rounded-lg bg-parch px-3 py-2 font-semibold focus:not-sr-only focus:absolute focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Scenery />
      <header className="relative z-[3] flex items-start justify-between gap-[11px] px-4 py-3 sm:px-[30px] sm:py-[22px] short:py-3">
        <Logo />
        <ThemeToggle />
      </header>
      {mascot}
      <main
        id="main"
        className={
          'pointer-events-none relative z-[5] m-0 flex flex-col items-center justify-start px-4 pb-12 ' +
          'sm:z-[3] sm:flex-1 sm:flex-row sm:items-center sm:px-[clamp(20px,6vw,84px)] sm:pb-6 ' +
          (align === 'end' ? 'sm:justify-end' : 'sm:justify-center')
        }
      >
        <section className="pointer-events-auto w-[min(460px,92vw)] flex-none">
          <div className="pc-paper pc-card overflow-hidden rounded-[16px] border border-line">
            {children}
          </div>
        </section>
      </main>
      {footer}
    </div>
  )
}
