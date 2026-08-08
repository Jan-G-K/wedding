import {
  guestbookInitials,
  type GuestbookAlign,
  type GuestbookFont,
  type GuestbookFrame,
  type GuestbookSize,
  type GuestbookStyle,
  type GuestbookTheme,
} from '@/lib/guestbook'

type Props = {
  name: string
  message: string
  dateLabel?: string
  style: GuestbookStyle
  className?: string
  preview?: boolean
}

export function GuestbookCard({
  name,
  message,
  dateLabel,
  style,
  className = '',
  preview = false,
}: Props) {
  const theme = style.theme as GuestbookTheme
  const frame = style.frame as GuestbookFrame
  const font = style.font as GuestbookFont
  const align = style.align as GuestbookAlign
  const size = style.size as GuestbookSize
  const initials = guestbookInitials(name || '?')

  return (
    <article
      className={`gb-card ${className}`.trim()}
      data-theme={theme}
      data-frame={frame}
      data-font={font}
      data-align={align}
      data-size={size}
      data-preview={preview ? 'true' : undefined}
    >
      <div className="gb-card__accent" aria-hidden="true" />
      <header className="gb-card__head">
        <span className="gb-card__avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="gb-card__meta">
          <h3 className="gb-card__name">{name || '—'}</h3>
          {dateLabel ? <p className="gb-card__date">{dateLabel}</p> : null}
        </div>
      </header>
      <p className="gb-card__message">{message || '…'}</p>
    </article>
  )
}
