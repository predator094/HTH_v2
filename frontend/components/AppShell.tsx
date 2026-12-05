'use client'

import type { ReactNode } from 'react'
import Scenery from './Scenery'
import { useTheme, type Theme } from '@/lib/client'

const THEME_META: Record<Theme, { icon: string; label: string; next: string }> = {
  day:   { icon: '☀️', label: 'Day',   next: 'dusk' },
  dusk:  { icon: '🌅', label: 'Dusk',  next: 'night' },
  night: { icon: '🌙', label: 'Night', next: 'day' },
}

function Logo() {
  return (
    <a href="/" className="flex items-center gap-[11px] rounded-xl no-underline" aria-label="Myobu — home">
      <div aria-hidden="true" className="flex h-[34px] w-[34px] items-center justify-center rounded-[11px] bg-gradient-to-br from-ember-400 to-ember-500 shadow-[0_4px_12px_rgba(185,111,76,.3)]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M4 14c3-1 5-1 8 0M20 14c-3-1-5-1-8 0" stroke="#fdf8ee" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="6.5" cy="11.5" r="1.4" fill="#fdf8ee" />
          <circle cx="17.5" cy="11.5" r="1.4" fill="#fdf8ee" />
        </svg>
      </div>
      <div aria-hidden="true">
        <div className="font-display text-[19px] font-semibold leading-none tracking-[.3px] text-ink">Myobu</div>
        <div className="mt-0.5 text-[11.5px] uppercase tracking-[1.2px] text-soft">hand to hand</div>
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
      className="flex cursor-pointer items-center gap-2 rounded-[13px] border border-line bg-parch px-3.5 py-2 font-display text-[13.5px] font-semibold text-ink shadow-chip transition-colors"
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
    <div className="relative min-h-screen w-full overflow-x-clip font-body text-ink">
      <a href="#main" className="sr-only z-50 rounded-lg bg-parch px-3 py-2 font-semibold focus:not-sr-only focus:absolute focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Scenery />
      <header className="relative z-[3] flex items-center justify-between gap-[11px] px-4 py-3 sm:px-[30px] sm:py-[22px]">
        <Logo />
        <ThemeToggle />
      </header>
      {mascot}
      <main
        id="main"
        className={
          'pointer-events-none relative z-[5] m-0 flex flex-col items-center justify-start px-4 pb-12 ' +
          'sm:z-[3] sm:min-h-[calc(100vh-92px)] sm:flex-row sm:items-center sm:px-[clamp(20px,6vw,84px)] sm:pb-16 ' +
          (align === 'end' ? 'sm:justify-end' : 'sm:justify-center')
        }
      >
        <section className="pointer-events-auto w-[min(460px,92vw)] flex-none">
          <div className="overflow-hidden rounded-card border border-line bg-parch shadow-card">
            {children}
          </div>
        </section>
      </main>
      {footer}
    </div>
  )
}
