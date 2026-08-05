import { useId, useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'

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
}

export function GuestbookForm({ labels }: { labels: Labels }) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>('idle')
  const panelId = useId()

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim()
    const message = String(form.get('message') || '').trim()

    if (!name || !message) {
      setStatus('error')
      return
    }

    setStatus('loading')
    const formEl = event.currentTarget

    try {
      const res = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          message,
          type: 'comment',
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
      formEl.reset()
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

      <div
        id={panelId}
        className="guestbook-compose__panel"
        hidden={!open}
      >
        <form className="space-y-6 pt-5" onSubmit={onSubmit}>
          <p className="text-base leading-relaxed text-ink-muted">{labels.intro}</p>

          <div className="space-y-2">
            <Label htmlFor="gb-name">{labels.name}</Label>
            <Input id="gb-name" name="name" required autoComplete="name" className="min-h-12 text-base" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gb-message">{labels.message}</Label>
            <Textarea id="gb-message" name="message" required rows={5} className="text-base" />
          </div>
          {status === 'success' && (
            <p
              className="rounded-lg border border-sage/30 bg-sage/10 p-4 text-base text-sage-dark"
              role="status"
              aria-live="polite"
            >
              {labels.success}
            </p>
          )}
          {(status === 'error' || status === 'unavailable') && (
            <p className="text-base text-red-700" role="alert" aria-live="assertive">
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
