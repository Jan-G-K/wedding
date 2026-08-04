import { useEffect, useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Dialog } from './Lightbox'

type Photo = {
  id: string
  uploader_name: string
  storage_path: string
  caption: string | null
  url?: string
}

type UploadLabels = {
  name: string
  caption: string
  file: string
  submit: string
  success: string
  error: string
  unavailable: string
}

export function WeddingPhotosSection({
  unlocked,
  lockedMessage,
  uploadTitle,
  emptyLabel,
  labels,
}: {
  unlocked: boolean
  lockedMessage: string
  uploadTitle: string
  emptyLabel: string
  labels: UploadLabels
}) {
  const [version, setVersion] = useState(0)

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <p className="rounded-2xl border border-line/80 bg-paper-warm/60 px-6 py-10 text-lg leading-relaxed text-ink-muted md:text-xl">
          {lockedMessage}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-16">
      <section className="mx-auto max-w-xl space-y-6">
        <h2 className="font-display text-3xl text-ink md:text-4xl">{uploadTitle}</h2>
        <PhotoUpload labels={labels} onUploaded={() => setVersion((value) => value + 1)} />
      </section>
      <section className="space-y-6">
        <GalleryGrid emptyLabel={emptyLabel} refreshKey={version} />
      </section>
    </div>
  )
}

export function PhotoUpload({
  labels,
  onUploaded,
}: {
  labels: UploadLabels
  onUploaded?: () => void
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>(
    'idle',
  )

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formEl = event.currentTarget
    setStatus('loading')

    try {
      const res = await fetch('/api/photos', {
        method: 'POST',
        body: new FormData(formEl),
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
      onUploaded?.()
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="space-y-4 rounded-2xl border border-line/80 bg-paper-warm/60 p-6" onSubmit={onSubmit}>
      <div className="space-y-2">
        <Label htmlFor="uploader">{labels.name}</Label>
        <Input id="uploader" name="name" required autoComplete="name" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="caption">{labels.caption}</Label>
        <Input id="caption" name="caption" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="files">{labels.file}</Label>
        <Input id="files" name="files" type="file" accept="image/*" multiple required />
      </div>
      {status === 'success' && (
        <p className="text-base text-sage-dark" role="status" aria-live="polite">
          {labels.success}
        </p>
      )}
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

export function GalleryGrid({
  emptyLabel,
  refreshKey = 0,
}: {
  emptyLabel: string
  refreshKey?: number
}) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState<Photo | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void (async () => {
      try {
        const res = await fetch('/api/photos')
        if (!res.ok) return
        const data = (await res.json()) as { photos?: Photo[] }
        if (!cancelled) setPhotos(data.photos ?? [])
      } catch {
        if (!cancelled) setPhotos([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  if (loading) {
    return null
  }

  if (!photos.length) {
    return <p className="text-center text-ink-muted">{emptyLabel}</p>
  }

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {photos.map((photo) => (
          <button
            key={photo.id}
            type="button"
            className="mb-4 block w-full break-inside-avoid overflow-hidden rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
            onClick={() => setActive(photo)}
          >
            <img
              src={photo.url}
              alt={photo.caption || photo.uploader_name}
              className="w-full object-cover transition duration-300 hover:scale-[1.02]"
              loading="lazy"
            />
            <span className="mt-2 block px-0.5 text-sm text-ink-muted">
              {photo.uploader_name}
              {photo.caption ? ` · ${photo.caption}` : ''}
            </span>
          </button>
        ))}
      </div>
      <Dialog
        open={Boolean(active)}
        onOpenChange={(open) => !open && setActive(null)}
        title={active?.caption || active?.uploader_name || ''}
      >
        {active?.url && (
          <div className="space-y-3">
            <img
              src={active.url}
              alt={active.caption || active.uploader_name}
              className="max-h-[70vh] w-full object-contain"
            />
            <p className="text-center text-ink-muted">
              {active.uploader_name}
              {active.caption ? ` · ${active.caption}` : ''}
            </p>
          </div>
        )}
      </Dialog>
    </>
  )
}
