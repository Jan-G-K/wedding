import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Dialog } from './Lightbox'

type Photo = {
  id: string
  storage_path: string
  url?: string
}

type UploadLabels = {
  file: string
  submit: string
  success: string
  error: string
  unavailable: string
  expand: string
  collapse: string
  loadingTitle: string
  loadingHint: string
  loadingProgress: string
}

type GalleryLabels = {
  title: string
  intro: string
  empty: string
  prev: string
  next: string
  uploadTitle: string
  uploadBadge: string
}

export function WeddingPhotosSection({
  unlocked,
  lockedMessage,
  gallery,
  labels,
}: {
  unlocked: boolean
  lockedMessage: string
  gallery: GalleryLabels
  labels: UploadLabels
}) {
  const [version, setVersion] = useState(0)

  if (!unlocked) {
    return (
      <div className="wp-locked">
        <p>{lockedMessage}</p>
      </div>
    )
  }

  return (
    <div className="wp-shell">
      <PhotoStrip
        emptyLabel={gallery.empty}
        title={gallery.title}
        intro={gallery.intro}
        prevLabel={gallery.prev}
        nextLabel={gallery.next}
        refreshKey={version}
      />
      <section className="wp-upload" aria-labelledby="wp-upload-heading">
        <PhotoUpload
          title={gallery.uploadTitle}
          badge={gallery.uploadBadge}
          labels={labels}
          onUploaded={() => setVersion((value) => value + 1)}
        />
      </section>
    </div>
  )
}

export function PhotoUpload({
  title,
  badge,
  labels,
  onUploaded,
}: {
  title: string
  badge: string
  labels: UploadLabels
  onUploaded?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>(
    'idle',
  )
  const panelId = useId()
  const loadingId = useId()
  const loadingRef = useRef<HTMLDialogElement>(null)
  const [progress, setProgress] = useState({ done: 0, total: 0 })

  useEffect(() => {
    const dialog = loadingRef.current
    if (status !== 'loading' || !dialog) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [status])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'loading') return
    const formEl = event.currentTarget
    setProgress({ done: 0, total: 0 })
    setStatus('loading')

    try {
      const form = new FormData(formEl)
      const files = form.getAll('files').filter((value): value is File => {
        if (!(value instanceof File) || value.size <= 0) return false
        const name = value.name.toLowerCase()
        const type = value.type.toLowerCase()
        const isVideo =
          type.startsWith('video/') ||
          name.endsWith('.mp4') ||
          name.endsWith('.mov') ||
          name.endsWith('.webm') ||
          name.endsWith('.m4v')
        return !isVideo
      })
      if (!files.length) {
        setStatus('error')
        return
      }

      let uploaded = 0
      let failure: 'error' | 'unavailable' | null = null
      setProgress({ done: 0, total: files.length })

      // Upload originals directly to storage to avoid the hosting provider's
      // request size limit. Process each photo separately so one failure does
      // not prevent the remaining photos from being uploaded.
      for (const [index, file] of files.entries()) {
        try {
          const metadata = { filename: file.name || 'photo.jpg', contentType: file.type }
          const signRes = await fetch('/api/photos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'sign', ...metadata, size: file.size }),
          })
          if (!signRes.ok) {
            failure = signRes.status === 503 ? 'unavailable' : 'error'
            if (failure === 'unavailable') break
            continue
          }
          const signed = (await signRes.json()) as { path: string; signedUrl: string }
          const uploadRes = await fetch(signed.signedUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: file,
          })
          if (!uploadRes.ok) throw new Error('Photo upload failed')

          const finalRes = await fetch('/api/photos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'finalize', ...metadata, path: signed.path }),
          })
          if (!finalRes.ok) {
            failure = finalRes.status === 503 ? 'unavailable' : 'error'
            continue
          }
          uploaded += 1
        } catch {
          failure = 'error'
        } finally {
          setProgress({ done: index + 1, total: files.length })
        }
      }

      if (uploaded > 0) onUploaded?.()
      if (failure) {
        setStatus(failure)
        return
      }
      setStatus('success')
      formEl.reset()
    } catch {
      setStatus('error')
    }
  }

  return (
    <div className="wp-compose">
      <button
        type="button"
        className="wp-compose__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="wp-compose__toggle-text">
          <span className="text-kicker text-gold">{badge}</span>
          <span id="wp-upload-heading" className="wp-compose__title">
            {title}
          </span>
        </span>
        <span className="wp-compose__chevron" aria-hidden="true">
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

      <div id={panelId} className="wp-compose__panel" hidden={!open}>
        {status === 'success' ? (
          <p className="wp-compose__status wp-compose__status--ok" role="status" aria-live="polite">
            {labels.success}
          </p>
        ) : (
          <form className="wp-compose__form" onSubmit={onSubmit} noValidate aria-busy={status === 'loading'}>
            <div className="wp-compose__field">
              <Label htmlFor="files">{labels.file}</Label>
              <Input
                id="files"
                name="files"
                type="file"
                accept="image/*,.heic,.heif,image/heic,image/heif"
                multiple
                required
                className="min-h-12 text-base"
              />
            </div>
            {(status === 'error' || status === 'unavailable') && (
              <p
                className="wp-compose__status wp-compose__status--err"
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
      {status === 'loading' && (
        <dialog
          ref={loadingRef}
          className="wp-loading"
          aria-labelledby={loadingId}
          onCancel={(event) => event.preventDefault()}
        >
          <div className="wp-loading__content">
            <div className="wp-loading__spinner" aria-hidden="true" />
            <h2 id={loadingId} className="wp-loading__title" role="status">
              {labels.loadingTitle}
            </h2>
            <p className="wp-loading__hint">{labels.loadingHint}</p>
            {progress.total > 0 && (
              <>
                <progress
                  className="wp-loading__progress"
                  value={progress.done}
                  max={progress.total}
                  aria-labelledby={loadingId}
                />
                <p className="wp-loading__count" aria-live="polite">
                  {labels.loadingProgress
                    .replace('{done}', String(progress.done))
                    .replace('{total}', String(progress.total))}
                </p>
              </>
            )}
          </div>
        </dialog>
      )}
    </div>
  )
}

function PhotoStrip({
  emptyLabel,
  title,
  intro,
  prevLabel,
  nextLabel,
  refreshKey = 0,
}: {
  emptyLabel: string
  title: string
  intro: string
  prevLabel: string
  nextLabel: string
  refreshKey?: number
}) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState<Photo | null>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const viewportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    if (refreshKey === 0) setLoading(true)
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

  function updateNavState() {
    const el = viewportRef.current
    if (!el) return
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth)
    setCanPrev(el.scrollLeft > 4)
    setCanNext(maxScroll > 4 && el.scrollLeft < maxScroll - 4)
  }

  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    updateNavState()
    el.addEventListener('scroll', updateNavState, { passive: true })
    const ro = new ResizeObserver(updateNavState)
    ro.observe(el)

    const images = Array.from(el.querySelectorAll('img'))
    for (const img of images) {
      if (!img.complete) img.addEventListener('load', updateNavState)
    }

    return () => {
      el.removeEventListener('scroll', updateNavState)
      ro.disconnect()
      for (const img of images) {
        img.removeEventListener('load', updateNavState)
      }
    }
  }, [photos, loading])

  function scrollByPage(direction: -1 | 1) {
    const el = viewportRef.current
    if (!el) return
    const mobile = window.matchMedia('(max-width: 640px)').matches
    const amount = mobile ? el.clientWidth : Math.max(el.clientWidth * 0.85, 280)
    el.scrollBy({ left: direction * amount, behavior: 'smooth' })
  }

  if (loading) {
    return null
  }

  return (
    <section className="wp-gallery" aria-labelledby="wp-gallery-heading">
      <div className="wp-gallery__head">
        <h2 id="wp-gallery-heading" className="wp-gallery__title">
          {title}
        </h2>
        <p className="wp-gallery__lead">{intro}</p>
      </div>

      {!photos.length ? (
        <p className="wp-empty" role="status">
          {emptyLabel}
        </p>
      ) : (
        <>
          <div className="wp-strip">
            <button
              type="button"
              className="wp-strip__nav wp-strip__nav--prev"
              aria-label={prevLabel}
              disabled={!canPrev}
              onClick={() => scrollByPage(-1)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <div ref={viewportRef} className="wp-strip__viewport" tabIndex={0}>
              {photos.map((photo, index) => (
                <button
                  key={photo.id}
                  type="button"
                  className="wp-strip__item"
                  onClick={() => setActive(photo)}
                  aria-label={`${title} ${index + 1}`}
                >
                  <span className="wp-strip__frame">
                    <img src={photo.url} alt="" loading="lazy" />
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="wp-strip__nav wp-strip__nav--next"
              aria-label={nextLabel}
              disabled={!canNext}
              onClick={() => scrollByPage(1)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>

          <Dialog
            open={Boolean(active)}
            onOpenChange={(open) => !open && setActive(null)}
            title={title}
          >
            {active?.url && (
              <img src={active.url} alt="" className="max-h-[70vh] w-full object-contain" />
            )}
          </Dialog>
        </>
      )}
    </section>
  )
}
