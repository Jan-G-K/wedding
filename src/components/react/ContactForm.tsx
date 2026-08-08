import { useId, useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'
import type { Lang } from '@/lib/site'

type Labels = {
  badge: string
  title: string
  intro: string
  name: string
  message: string
  replyTo: string
  replyToHint: string
  submit: string
  success: string
  error: string
  unavailable: string
  expand: string
  collapse: string
}

export function ContactForm({ lang, labels }: { lang: Lang; labels: Labels }) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>(
    'idle',
  )
  const panelId = useId()

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formEl = event.currentTarget
    const form = new FormData(formEl)
    const fullName = String(form.get('full_name') || '').trim()
    const message = String(form.get('message') || '').trim()
    const replyTo = String(form.get('reply_to') || '').trim()

    if (!fullName || !message || !replyTo) {
      setStatus('error')
      return
    }

    setStatus('loading')

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          message,
          reply_to: replyTo,
          language: lang,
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
      formEl.reset()
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="contact-compose">
      <button
        type="button"
        className="contact-compose__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="contact-compose__toggle-text">
          <span className="text-kicker text-gold">{labels.badge}</span>
          <span id="contact-form-heading" className="contact-compose__title">
            {labels.title}
          </span>
        </span>
        <span className="contact-compose__chevron" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
        <span className="sr-only">{open ? labels.collapse : labels.expand}</span>
      </button>

      <div id={panelId} className="contact-compose__panel" hidden={!open}>
        {status === 'success' ? (
          <p
            className="contact-compose__status contact-compose__status--ok"
            role="status"
            aria-live="polite"
          >
            {labels.success}
          </p>
        ) : (
          <form className="contact-compose__form" onSubmit={onSubmit} noValidate>
            <p className="contact-compose__intro">{labels.intro}</p>

            <div className="contact-compose__field">
              <Label htmlFor="contact-name">{labels.name}</Label>
              <Input
                id="contact-name"
                name="full_name"
                autoComplete="name"
                required
                maxLength={200}
                className="min-h-12 text-base"
              />
            </div>

            <div className="contact-compose__field">
              <Label htmlFor="contact-message">{labels.message}</Label>
              <Textarea
                id="contact-message"
                name="message"
                required
                rows={6}
                maxLength={5000}
                className="text-base"
              />
            </div>

            <div className="contact-compose__field">
              <Label htmlFor="contact-reply">{labels.replyTo}</Label>
              <Input
                id="contact-reply"
                name="reply_to"
                autoComplete="email"
                required
                maxLength={300}
                placeholder={labels.replyToHint}
                className="min-h-12 text-base"
              />
            </div>

            {(status === 'error' || status === 'unavailable') && (
              <p
                className="contact-compose__status contact-compose__status--err"
                role="alert"
                aria-live="assertive"
              >
                {status === 'unavailable' ? labels.unavailable : labels.error}
              </p>
            )}

            <Button type="submit" disabled={status === 'loading'} className="min-h-12 w-full sm:w-auto">
              {labels.submit}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
