import { useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'
import type { Lang } from '@/lib/site'

type Labels = {
  name: string
  email: string
  ceremony: string
  reception: string
  guests: string
  dietary: string
  message: string
  submit: string
  success: string
  error: string
  unavailable: string
}

export function RSVPForm({ lang, labels }: { lang: Lang; labels: Labels }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>('idle')

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setStatus('loading')

    try {
      const res = await fetch('/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(form.get('name') || ''),
          email: String(form.get('email') || ''),
          attending_ceremony: form.get('ceremony') === 'on',
          attending_reception: form.get('reception') === 'on',
          guest_count: Number(form.get('guests') || 1),
          dietary_notes: String(form.get('dietary') || ''),
          message: String(form.get('message') || ''),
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
      setStatus('success')
      event.currentTarget.reset()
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
    <form className="space-y-5" onSubmit={onSubmit}>
      <div className="space-y-2">
        <Label htmlFor="name">{labels.name}</Label>
        <Input id="name" name="name" required autoComplete="name" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">{labels.email}</Label>
        <Input id="email" name="email" type="email" autoComplete="email" />
      </div>
      <fieldset className="space-y-3">
        <legend className="sr-only">Attendance</legend>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
          <input type="checkbox" name="ceremony" className="size-5 accent-sage" />
          {labels.ceremony}
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
          <input type="checkbox" name="reception" className="size-5 accent-sage" />
          {labels.reception}
        </label>
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="guests">{labels.guests}</Label>
        <Input id="guests" name="guests" type="number" min={1} max={10} defaultValue={1} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="dietary">{labels.dietary}</Label>
        <Input id="dietary" name="dietary" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="message">{labels.message}</Label>
        <Textarea id="message" name="message" />
      </div>
      {(status === 'error' || status === 'unavailable') && (
        <p className="text-base text-red-700" role="alert" aria-live="assertive">
          {status === 'unavailable' ? labels.unavailable : labels.error}
        </p>
      )}
      <Button type="submit" disabled={status === 'loading'}>
        {labels.submit}
      </Button>
    </form>
  )
}
