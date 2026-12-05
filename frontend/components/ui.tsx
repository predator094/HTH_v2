'use client'

/**
 * Myobu UI primitives. Every screen builds from these so colours, type,
 * radii and focus/disabled behaviour stay consistent.
 */
import {
  forwardRef, useId, useRef, useState, useEffect,
  type ButtonHTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes,
  type ReactNode, type KeyboardEvent,
} from 'react'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

// ── Button ────────────────────────────────────────────────────────────────────
type Variant = 'primary' | 'moss' | 'danger' | 'soft' | 'ghost' | 'link'
type Size    = 'sm' | 'md' | 'lg'

const VARIANTS: Record<Variant, string> = {
  primary: 'text-white bg-[var(--accent)] shadow-[0_4px_0_var(--accent2),0_10px_20px_-8px_rgba(0,0,0,.35)] hover:brightness-110 active:translate-y-[2px] active:shadow-[0_2px_0_var(--accent2)]',
  moss:    'text-white bg-gradient-to-br from-moss-500 to-moss-600 shadow-moss hover:brightness-105',
  danger:  'text-white bg-gradient-to-br from-[#b04848] to-[#8f3434] shadow-danger hover:brightness-105',
  soft:    'text-ink bg-[var(--chip)] hover:brightness-95',
  ghost:   'text-ink border-[1.5px] border-line bg-transparent hover:bg-[var(--chip)]',
  link:    'text-soft bg-transparent underline-offset-4 hover:underline !p-0 !shadow-none',
}
const SIZES: Record<Size, string> = {
  sm: 'text-[13px] px-3.5 py-2 rounded-[11px]',
  md: 'text-[15px] px-5 py-[13px] rounded-[14px]',
  lg: 'text-base px-5 py-3.5 rounded-[15px]',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
  busy?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', block, busy, className, disabled, type = 'button', children, ...rest }, ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cx(
        'inline-flex items-center justify-center gap-2 font-display font-semibold transition-all duration-200 cursor-pointer',
        'disabled:cursor-not-allowed',
        busy ? '!cursor-wait opacity-70'
          : (variant === 'primary' || variant === 'moss' || variant === 'danger')
            ? 'disabled:bg-none disabled:bg-[var(--chip)] disabled:text-soft disabled:shadow-none disabled:hover:brightness-100 disabled:active:translate-y-0'
            : 'disabled:opacity-60',
        VARIANTS[variant], SIZES[size], block && 'w-full', className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
})

export function ButtonLink({ variant = 'primary', size = 'md', block, className, ...rest }:
  React.AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size; block?: boolean }) {
  return (
    <a
      className={cx(
        'inline-flex items-center justify-center gap-2 font-display font-semibold no-underline transition-all duration-200',
        VARIANTS[variant], SIZES[size], block && 'w-full', className,
      )}
      {...rest}
    />
  )
}

// ── Text field ────────────────────────────────────────────────────────────────
const fieldBase = 'w-full rounded-[14px] border-[1.5px] bg-[var(--field)] text-ink outline-none transition-colors'

interface FieldShellProps {
  label: ReactNode
  hideLabel?: boolean
  hint?: ReactNode
  error?: string
  id: string
  children: ReactNode
  className?: string
}
function FieldShell({ label, hideLabel, hint, error, id, children, className }: FieldShellProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-xs font-bold uppercase tracking-[1px] text-soft'}>
        {label}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs leading-snug text-soft">{hint}</p>}
      {error && <ErrorText id={`${id}-err`} className="mt-2">{error}</ErrorText>}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: ReactNode; hideLabel?: boolean; hint?: ReactNode; error?: string; wrapperClassName?: string
  /** Mark invalid when the error message is rendered elsewhere (pass its id via aria-describedby). */
  invalid?: boolean
}
export const TextField = forwardRef<HTMLInputElement, InputProps>(function TextField(
  { label, hideLabel, hint, error, invalid, wrapperClassName, className, id, ...rest }, ref,
) {
  const auto = useId()
  const fid = id ?? auto
  const bad = !!error || !!invalid
  const describedBy = error ? `${fid}-err` : hint ? `${fid}-hint` : undefined
  return (
    <FieldShell label={label} hideLabel={hideLabel} hint={hint} error={error} id={fid} className={wrapperClassName}>
      <input
        ref={ref}
        id={fid}
        aria-invalid={bad || undefined}
        aria-describedby={describedBy}
        className={cx(fieldBase, 'px-3.5 py-[11px] text-sm', bad ? 'border-danger' : 'border-line', className)}
        {...rest}
      />
    </FieldShell>
  )
})

type AreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: ReactNode; hideLabel?: boolean; hint?: ReactNode; error?: string }
export function TextArea({ label, hideLabel, hint, error, className, id, ...rest }: AreaProps) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell label={label} hideLabel={hideLabel} hint={hint} error={error} id={fid}>
      <textarea
        id={fid}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined}
        className={cx(fieldBase, 'h2h-scroll min-h-[128px] resize-y rounded-2xl px-[15px] py-3.5 text-[14.5px] leading-relaxed', error ? 'border-danger' : 'border-line', className)}
        {...rest}
      />
    </FieldShell>
  )
}

export function ErrorText({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <p id={id} role="alert" className={cx('flex items-start gap-1.5 text-[13px] leading-snug text-danger', className)}>
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" className="mt-px shrink-0">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
        <path d="M12 7.5v5.5M12 16.5v.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span>{children}</span>
    </p>
  )
}

// ── Segmented tabs (WAI-ARIA tabs pattern, arrow-key navigation) ─────────────
export interface TabItem<T extends string> { value: T; label: ReactNode; tone?: 'danger' }
export function Tabs<T extends string>({ items, value, onChange, label, idBase, className, size = 'md', variant = 'paper' }: {
  items: TabItem<T>[]; value: T; onChange: (v: T) => void; label: string; idBase: string; className?: string; size?: 'sm' | 'md'
  /** paper: the active tab is a raised paper slip; pill: a red vermilion pill (main navigation) */
  variant?: 'paper' | 'pill'
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent, i: number) => {
    let n = -1
    if (e.key === 'ArrowRight') n = (i + 1) % items.length
    else if (e.key === 'ArrowLeft') n = (i - 1 + items.length) % items.length
    else if (e.key === 'Home') n = 0
    else if (e.key === 'End') n = items.length - 1
    if (n < 0) return
    e.preventDefault()
    onChange(items[n].value)
    refs.current[n]?.focus()
  }
  return (
    <div role="tablist" aria-label={label} className={cx('flex gap-1.5 rounded-[14px] bg-[var(--chip)] p-[5px]', className)}>
      {items.map((it, i) => {
        const on = it.value === value
        return (
          <button
            key={it.value}
            ref={el => { refs.current[i] = el }}
            type="button"
            role="tab"
            id={`${idBase}-tab-${it.value}`}
            aria-selected={on}
            aria-controls={`${idBase}-panel`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(it.value)}
            onKeyDown={e => onKey(e, i)}
            className={cx(
              'inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] font-display font-semibold transition-all duration-200',
              size === 'sm' ? 'p-2 text-sm' : 'p-[9px] text-[14.5px]',
              !on && 'bg-transparent text-soft hover:text-ink',
              on && variant === 'pill' && 'bg-[var(--accent)] text-white shadow-[0_3px_0_var(--accent2),0_6px_12px_-4px_rgba(0,0,0,.3)]',
              on && variant === 'paper' && 'bg-parch shadow-tab',
              on && variant === 'paper' && (it.tone === 'danger' ? 'text-ember-ink' : 'text-ink'),
            )}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

export function TabPanel({ idBase, active, children, className }: { idBase: string; active: string; children: ReactNode; className?: string }) {
  return (
    <div role="tabpanel" id={`${idBase}-panel`} aria-labelledby={`${idBase}-tab-${active}`} className={className}>
      {children}
    </div>
  )
}

// ── Copy button with feedback ────────────────────────────────────────────────
export async function copyText(value: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(value); return true } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea')
    ta.value = value; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'
    document.body.appendChild(ta); ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch { return false }
}

export function CopyButton({ value, label = 'Copy', copiedLabel = 'Copied ✓', onCopied, ...btn }:
  Omit<ButtonProps, 'value' | 'onClick'> & { value: string; label?: ReactNode; copiedLabel?: ReactNode; onCopied?: () => void }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  const t = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (t.current) clearTimeout(t.current) }, [])
  const go = async () => {
    const ok = await copyText(value)
    setState(ok ? 'ok' : 'fail')
    if (ok) onCopied?.()
    if (t.current) clearTimeout(t.current)
    t.current = setTimeout(() => setState('idle'), 1800)
  }
  return (
    <Button onClick={go} {...btn}>
      <span aria-live="polite">{state === 'ok' ? copiedLabel : state === 'fail' ? 'Select & copy manually' : label}</span>
    </Button>
  )
}

// ── Small display pieces ─────────────────────────────────────────────────────
export function StatusPill({ children, tone = 'moss' }: { children: ReactNode; tone?: 'moss' | 'gold' | 'ember' }) {
  const dot = { moss: 'bg-moss-400', gold: 'bg-gold-400', ember: 'bg-ember-400' }[tone]
  const txt = tone === 'ember' ? 'text-ember-ink bg-ember-400/15' : 'text-moss-ink bg-moss-400/15'
  return (
    <div className={cx('mb-3.5 inline-flex items-center gap-[7px] rounded-full px-3 py-1.5 text-[12.5px] font-bold', txt)}>
      <span aria-hidden="true" className={cx('inline-block h-[7px] w-[7px] rounded-full', dot)} />
      {children}
    </div>
  )
}

export function Heading({ children, className }: { children: ReactNode; className?: string }) {
  return <h1 className={cx('mb-1 font-display text-2xl font-semibold leading-tight text-ink', className)}>{children}</h1>
}
export function Lede({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('mb-5 text-sm leading-normal text-soft', className)}>{children}</p>
}

export function ProgressBar({ value, label, tone = 'ember', thin }: { value: number; label: string; tone?: 'ember' | 'moss'; thin?: boolean }) {
  return (
    <div
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}
      className={cx('overflow-hidden rounded-full bg-moss-400/15', thin ? 'h-1.5' : 'h-[9px]')}
    >
      <div
        className={cx('h-full rounded-full transition-[width] duration-200 ease-out',
          tone === 'ember' ? 'bg-gradient-to-r from-gold-400 to-ember-400' : 'bg-gradient-to-r from-moss-400 to-moss-600')}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

export function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4">
      <div aria-hidden="true" className="h-8 w-8 rounded-full border-[3px] border-moss-400/30 border-t-moss-400 [animation:h2h-spinner_.8s_linear_infinite]" />
      <p className="font-display text-base text-soft">{label}</p>
    </div>
  )
}

export function FileGlyph({ size = 30 }: { size?: number }) {
  return (
    <div aria-hidden="true" className="flex shrink-0 items-center justify-center rounded-lg bg-ember-400/20" style={{ width: size, height: size }}>
      <svg width={size / 2} height={size / 2} viewBox="0 0 24 24" fill="none">
        <path d="M14 3v5h5" stroke="#b96f4c" strokeWidth="2" strokeLinejoin="round" />
        <path d="M14 3H6v18h12V8l-4-5z" stroke="#b96f4c" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

/** One row in a file list: icon, name + size, and a trailing action. */
export function FileRow({ name, size, action, children }: { name: string; size: string; action?: ReactNode; children?: ReactNode }) {
  return (
    <li className="list-none">
      <div className="flex items-center gap-2.5 rounded-xl bg-gold-400/[.12] px-3 py-2.5">
        <FileGlyph size={32} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13.5px] font-semibold text-ink" title={name}>{name}</div>
          <div className="text-xs text-soft">{size}</div>
        </div>
        {action}
      </div>
      {children}
    </li>
  )
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line bg-parch px-1.5 py-px font-body text-[11px] font-bold text-soft">{children}</kbd>
}

// ── Icons (paper-cut UI) ─────────────────────────────────────────────────────
const ICONS = {
  send: <path d="M2 11 22 3l-7 19-3-8-10-3Zm10 3 2 5 4-12-6 7Z" fill="currentColor" stroke="none" />,
  receive: <path d="M12 4v11m0 0-4-4m4 4 4-4M4 19h16" />,
  upload: <><path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17 18" /><path d="M12 12v7m0-7-3 3m3-3 3 3" /></>,
  calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4m6-4v4" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  file: <><path d="M14 3H6v18h12V8l-4-5z" /><path d="M14 3v5h5" /></>,
  note: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
} as const
export type IconName = keyof typeof ICONS

/** Decorative stroke icon sized to the surrounding text (1em by default). */
export function Icon({ name, size = '1em', className }: { name: IconName; size?: number | string; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cx('shrink-0', className)}>
      {ICONS[name]}
    </svg>
  )
}
