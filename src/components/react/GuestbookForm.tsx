import { useState, type FormEvent } from 'react'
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
}

export function GuestbookForm({
  labels,
}: {
  labels: Labels
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>('idle')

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
      // Gentle refresh so the new entry appears without an abrupt flash
      window.setTimeout(() => {
        window.location.assign(window.location.pathname + window.location.search + '#guestbook-entries')
      }, 1600)
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="space-y-6" onSubmit={onSubmit}>
      <header className="space-y-3 border-b border-line pb-5">
        <p className="text-kicker text-sage-dark">{labels.badge}</p>
        <h2 id="guestbook-write-heading" className="font-display text-2xl leading-tight text-ink md:text-3xl">
          {labels.title}
        </h2>
        <p className="text-base leading-relaxed text-ink-muted">{labels.intro}</p>
      </header>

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
  )
}
