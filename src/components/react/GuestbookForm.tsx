import { useId, useMemo, useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'
import { GuestbookCard } from './GuestbookCard'
import {
  DEFAULT_GUESTBOOK_STYLE,
  guestbookAligns,
  guestbookFonts,
  guestbookFrames,
  guestbookSizes,
  guestbookThemes,
  type GuestbookAlign,
  type GuestbookFont,
  type GuestbookFrame,
  type GuestbookSize,
  type GuestbookStyle,
  type GuestbookTheme,
} from '@/lib/guestbook'

type Labels = {
  badge: string
  title: string
  intro: string
  name: string
  message: string
  submit: string
  success: string
  error: string
  unavailable: string
  expand: string
  collapse: string
  advancedToggle: string
  advancedHint: string
  themeLabel: string
  frameLabel: string
  fontLabel: string
  alignLabel: string
  sizeLabel: string
  previewLabel: string
  previewPlaceholder: string
  themes: Record<GuestbookTheme, string>
  frames: Record<GuestbookFrame, string>
  fonts: Record<GuestbookFont, string>
  aligns: Record<GuestbookAlign, string>
  sizes: Record<GuestbookSize, string>
}

export function GuestbookForm({ labels }: { labels: Labels }) {
  const [open, setOpen] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>('idle')
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [style, setStyle] = useState<GuestbookStyle>(DEFAULT_GUESTBOOK_STYLE)
  const panelId = useId()
  const advancedId = useId()

  const previewName = name.trim() || labels.name
  const previewMessage = message.trim() || labels.previewPlaceholder

  const isAdvancedCustomized = useMemo(
    () =>
      style.theme !== DEFAULT_GUESTBOOK_STYLE.theme ||
      style.frame !== DEFAULT_GUESTBOOK_STYLE.frame ||
      style.font !== DEFAULT_GUESTBOOK_STYLE.font ||
      style.align !== DEFAULT_GUESTBOOK_STYLE.align ||
      style.size !== DEFAULT_GUESTBOOK_STYLE.size,
    [style],
  )

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    const trimmedMessage = message.trim()

    if (!trimmedName || !trimmedMessage) {
      setStatus('error')
      return
    }

    setStatus('loading')

    try {
      const res = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          message: trimmedMessage,
          type: 'comment',
          style_theme: style.theme,
          style_frame: style.frame,
          style_font: style.font,
          style_align: style.align,
          style_size: style.size,
        }),
      })

      if (res.status === 503) {
        setStatus('unavailable')
        return
      }
      if (!res.ok) {
        setStatus('error')
        return
      }
      setStatus('success')
      setName('')
      setMessage('')
      setStyle(DEFAULT_GUESTBOOK_STYLE)
      setAdvancedOpen(false)
      window.setTimeout(() => {
        window.location.assign(window.location.pathname + window.location.search + '#guestbook-entries')
      }, 1600)
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="guestbook-compose">
      <button
        type="button"
        className="guestbook-compose__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="guestbook-compose__toggle-text">
          <span className="text-kicker text-sage-dark">{labels.badge}</span>
          <span id="guestbook-write-heading" className="font-display text-2xl leading-tight text-ink md:text-3xl">
            {labels.title}
          </span>
        </span>
        <span className="guestbook-compose__chevron" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="sr-only">{open ? labels.collapse : labels.expand}</span>
      </button>

      <div id={panelId} className="guestbook-compose__panel" hidden={!open}>
        <form className="guestbook-compose__form" onSubmit={onSubmit}>
          <p className="guestbook-compose__intro">{labels.intro}</p>

          <div className="guestbook-compose__field">
            <Label htmlFor="gb-name">{labels.name}</Label>
            <Input
              id="gb-name"
              name="name"
              required
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="min-h-12 text-base"
            />
          </div>
          <div className="guestbook-compose__field">
            <Label htmlFor="gb-message">{labels.message}</Label>
            <Textarea
              id="gb-message"
              name="message"
              required
              rows={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="text-base"
            />
          </div>

          <div className="guestbook-advanced">
            <button
              type="button"
              className="guestbook-advanced__toggle"
              aria-expanded={advancedOpen}
              aria-controls={advancedId}
              onClick={() => setAdvancedOpen((value) => !value)}
            >
              <span>
                {labels.advancedToggle}
                {isAdvancedCustomized && !advancedOpen ? ' · …' : ''}
              </span>
              <span className="guestbook-advanced__chevron" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>

            <div id={advancedId} className="guestbook-advanced__panel" hidden={!advancedOpen}>
              <p className="guestbook-advanced__hint">{labels.advancedHint}</p>

              <fieldset className="guestbook-advanced__group">
                <legend>{labels.themeLabel}</legend>
                <div className="guestbook-advanced__chips" role="radiogroup" aria-label={labels.themeLabel}>
                  {guestbookThemes.map((theme) => (
                    <button
                      key={theme}
                      type="button"
                      role="radio"
                      aria-checked={style.theme === theme}
                      className={`guestbook-chip guestbook-chip--theme guestbook-chip--${theme}${
                        style.theme === theme ? ' is-active' : ''
                      }`}
                      onClick={() => setStyle((current) => ({ ...current, theme }))}
                    >
                      <span className="guestbook-chip__swatch" aria-hidden="true" />
                      {labels.themes[theme]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="guestbook-advanced__group">
                <legend>{labels.frameLabel}</legend>
                <div className="guestbook-advanced__chips" role="radiogroup" aria-label={labels.frameLabel}>
                  {guestbookFrames.map((frame) => (
                    <button
                      key={frame}
                      type="button"
                      role="radio"
                      aria-checked={style.frame === frame}
                      className={`guestbook-chip${style.frame === frame ? ' is-active' : ''}`}
                      onClick={() => setStyle((current) => ({ ...current, frame }))}
                    >
                      {labels.frames[frame]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="guestbook-advanced__group">
                <legend>{labels.fontLabel}</legend>
                <div className="guestbook-advanced__chips" role="radiogroup" aria-label={labels.fontLabel}>
                  {guestbookFonts.map((font) => (
                    <button
                      key={font}
                      type="button"
                      role="radio"
                      aria-checked={style.font === font}
                      className={`guestbook-chip guestbook-chip--font guestbook-chip--font-${font}${
                        style.font === font ? ' is-active' : ''
                      }`}
                      onClick={() => setStyle((current) => ({ ...current, font }))}
                    >
                      {labels.fonts[font]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="guestbook-advanced__group">
                <legend>{labels.alignLabel}</legend>
                <div className="guestbook-advanced__chips" role="radiogroup" aria-label={labels.alignLabel}>
                  {guestbookAligns.map((align) => (
                    <button
                      key={align}
                      type="button"
                      role="radio"
                      aria-checked={style.align === align}
                      className={`guestbook-chip${style.align === align ? ' is-active' : ''}`}
                      onClick={() => setStyle((current) => ({ ...current, align }))}
                    >
                      {labels.aligns[align]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="guestbook-advanced__group">
                <legend>{labels.sizeLabel}</legend>
                <div className="guestbook-advanced__chips" role="radiogroup" aria-label={labels.sizeLabel}>
                  {guestbookSizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={style.size === size}
                      className={`guestbook-chip${style.size === size ? ' is-active' : ''}`}
                      onClick={() => setStyle((current) => ({ ...current, size }))}
                    >
                      {labels.sizes[size]}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          </div>

          {advancedOpen && (
            <div className="guestbook-advanced__preview">
              <p className="guestbook-advanced__preview-label">{labels.previewLabel}</p>
              <GuestbookCard
                name={previewName}
                message={previewMessage}
                style={style}
                preview
              />
            </div>
          )}

          {status === 'success' && (
            <p className="guestbook-compose__status guestbook-compose__status--ok" role="status" aria-live="polite">
              {labels.success}
            </p>
          )}
          {(status === 'error' || status === 'unavailable') && (
            <p className="guestbook-compose__status guestbook-compose__status--err" role="alert" aria-live="assertive">
              {status === 'unavailable' ? labels.unavailable : labels.error}
            </p>
          )}

          <Button
            type="submit"
            disabled={status === 'loading' || status === 'success'}
            className="min-h-12 w-full sm:w-auto"
          >
            {labels.submit}
          </Button>
        </form>
      </div>
    </div>
  )
}
