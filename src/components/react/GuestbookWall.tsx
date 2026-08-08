import { useMemo, useState } from 'react'
import { GuestbookCard } from './GuestbookCard'
import type { GuestbookPublicEntry } from '@/lib/guestbook'

type Labels = {
  empty: string
  showMore: string
  showing: string
}

type Props = {
  entries: GuestbookPublicEntry[]
  locale: string
  labels: Labels
  pageSize?: number
}

function formatEntryDate(iso: string, locale: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function GuestbookWall({ entries, locale, labels, pageSize = 12 }: Props) {
  const [visibleCount, setVisibleCount] = useState(Math.min(pageSize, entries.length))

  const visible = useMemo(() => entries.slice(0, visibleCount), [entries, visibleCount])
  const remaining = Math.max(0, entries.length - visibleCount)

  if (!entries.length) {
    return <p className="guestbook-empty">{labels.empty}</p>
  }

  return (
    <div className="guestbook-wall">
      <p className="guestbook-wall__count" aria-live="polite">
        {labels.showing
          .replace('{shown}', String(visible.length))
          .replace('{total}', String(entries.length))}
      </p>
      <ul className="guestbook-wall__grid">
        {visible.map((entry) => (
          <li key={entry.id} className="guestbook-wall__item">
            <GuestbookCard
              name={entry.name}
              message={entry.message}
              dateLabel={formatEntryDate(entry.created_at, locale)}
              style={entry.style}
            />
          </li>
        ))}
      </ul>
      {remaining > 0 && (
        <div className="guestbook-wall__more">
          <button
            type="button"
            className="guestbook-wall__more-btn"
            onClick={() => setVisibleCount((count) => Math.min(count + pageSize, entries.length))}
          >
            {labels.showMore.replace('{count}', String(Math.min(pageSize, remaining)))}
          </button>
        </div>
      )}
    </div>
  )
}
