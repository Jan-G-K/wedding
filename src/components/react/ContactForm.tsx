import { useState, type FormEvent } from 'react'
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
}

export function ContactForm({ lang, labels }: { lang: Lang; labels: Labels }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>(
    'idle',
  )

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

  if (status === 'success') {
    return (
      <p
        className="rounded-lg border border-sage/30 bg-sage/10 p-4 text-base text-sage-dark"
        role="status"
        aria-live="polite"
      >
        {labels.success}
      </p>
    )
  }

  return (
    <form className="space-y-6" onSubmit={onSubmit} noValidate>
      <header className="space-y-3 border-b border-line pb-5">
        <p className="text-kicker text-gold">{labels.badge}</p>
        <h2 className="font-display text-2xl leading-tight text-ink md:text-3xl">{labels.title}</h2>
        <p className="text-base leading-relaxed text-ink-muted md:text-lg">{labels.intro}</p>
      </header>

      <div className="space-y-2">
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

      <div className="space-y-2">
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

      <div className="space-y-2">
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
        <p className="text-base text-red-700" role="alert" aria-live="assertive">
          {status === 'unavailable' ? labels.unavailable : labels.error}
        </p>
      )}

      <Button type="submit" disabled={status === 'loading'} className="min-h-12 w-full sm:w-auto">
        {labels.submit}
      </Button>
    </form>
  )
}
