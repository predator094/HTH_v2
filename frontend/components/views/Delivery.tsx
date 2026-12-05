'use client'

import { formatBytes, formatExpiry, type ShareMeta } from '@/lib/api'
import { useDownloader } from '@/lib/client'
import { Button, CopyButton, ErrorText, FileRow, Heading, Lede, ProgressBar, StatusPill } from '../ui'

/** What the recipient sees once a delivery is unlocked: file downloads or the note. */
export default function Delivery({ meta, shareId, passcode, content, footer }: {
  meta: ShareMeta; shareId: string; passcode?: string; content?: string | null; footer?: React.ReactNode
}) {
  const { download, activeId, pct, error } = useDownloader(shareId, passcode)
  const n = meta.files.length
  const label = meta.type === 'files' ? `${n} file${n !== 1 ? 's' : ''} delivered` : 'Note delivered'

  return (
    <div className="animate-viewin p-[30px] max-sm:px-5 short:py-5">
      <StatusPill>{label}</StatusPill>
      <Heading>Myobu brought you something.</Heading>
      <Lede className="mb-3">
        {meta.type === 'files' ? "It carried these the whole way over. Take them when you're ready." : "A note, delivered. It's yours to keep."}
      </Lede>
      <p className="mb-4 text-xs text-soft">
        {meta.one_time
          ? <span className="inline-flex items-center gap-1.5 rounded-full bg-ember-400/15 px-2.5 py-1 font-bold text-ember-ink">⚡ One-time — gone after this visit</span>
          : <>Available until {formatExpiry(meta.expires_at)}</>}
      </p>

      {meta.type === 'files' && (
        <ul aria-label="Delivered files" className="m-0 flex flex-col gap-2 p-0">
          {meta.files.map(f => {
            const busy = activeId === f.file_id
            return (
              <FileRow
                key={f.file_id} name={f.name} size={formatBytes(f.size)}
                action={
                  <Button variant="moss" size="sm" className="min-w-[96px]" busy={busy} onClick={() => download(f)} aria-label={`Download ${f.name}`}>
                    {busy ? `${pct}%` : 'Download'}
                  </Button>
                }
              >
                {busy && <div className="mt-1.5"><ProgressBar value={pct} label={`Downloading ${f.name}`} tone="moss" thin /></div>}
              </FileRow>
            )
          })}
        </ul>
      )}
      {error && <ErrorText className="mt-3">{error}</ErrorText>}

      {meta.type === 'text' && content != null && (
        <>
          <div
            tabIndex={0} aria-label="Delivered note"
            className="h2h-scroll mb-3.5 max-h-[180px] overflow-auto whitespace-pre-wrap break-words rounded-[14px] border-[1.5px] border-line bg-[var(--field)] px-[15px] py-3.5 text-[14.5px] leading-relaxed text-ink"
          >
            {content}
          </div>
          <CopyButton value={content} variant="moss" block label="Copy the note" copiedLabel="Copied to clipboard ✓" />
        </>
      )}

      {footer}
    </div>
  )
}
