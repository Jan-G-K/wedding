import { useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'

type Labels = {
  name: string
  message: string
  song: string
  typeComment: string
  typeSong: string
  submit: string
  success: string
  error: string
  unavailable: string
}

export function GuestbookForm({ labels }: { labels: Labels }) {
  const [type, setType] = useState<'comment' | 'song_wish'>('comment')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>('idle')

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setStatus('loading')

    try {
      const res = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(form.get('name') || ''),
          message: String(form.get('message') || ''),
          type,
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
      // Show the new message after a short beat (approved immediately for now)
      window.setTimeout(() => {
        window.location.reload()
      }, 700)
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={type === 'comment' ? 'default' : 'outline'}
          onClick={() => setType('comment')}
        >
          {labels.typeComment}
        </Button>
        <Button
          type="button"
          variant={type === 'song_wish' ? 'default' : 'outline'}
          onClick={() => setType('song_wish')}
        >
          {labels.typeSong}
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="gb-name">{labels.name}</Label>
        <Input id="gb-name" name="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="gb-message">
          {type === 'song_wish' ? labels.song : labels.message}
        </Label>
        <Textarea id="gb-message" name="message" required />
      </div>
      {status === 'success' && (
        <p className="text-sm text-sage-dark">{labels.success}</p>
      )}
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
