import { useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'

type Labels = {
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
      event.currentTarget.reset()
      window.setTimeout(() => window.location.reload(), 700)
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-2">
        <Label htmlFor="gb-name">{labels.name}</Label>
        <Input id="gb-name" name="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="gb-message">{labels.message}</Label>
        <Textarea id="gb-message" name="message" required rows={5} />
      </div>
      {status === 'success' && <p className="text-sm text-sage-dark">{labels.success}</p>}
      {(status === 'error' || status === 'unavailable') && (
        <p className="text-sm text-red-700">
          {status === 'unavailable' ? labels.unavailable : labels.error}
        </p>
      )}
      <Button type="submit" disabled={status === 'loading'}>
        {labels.submit}
      </Button>
    </form>
  )
}
