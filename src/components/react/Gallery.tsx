import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Download } from 'lucide-react'
import { getPhotoDownload } from '@/lib/photo-download'
import type { Lang } from '@/lib/site'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Dialog } from './Lightbox'
import { JustifiedPhotoGrid } from './JustifiedPhotoGrid'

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
  uploadMore: string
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
  pagination: string
  pagePrevious: string
  pageNext: string
  pageLabel: string
  pageStatus: string
  photoRange: string
  galleryLoading: string
  galleryError: string
  retry: string
  download: string
  lang: Lang
}

const PHOTOS_PER_PAGE = 12

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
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
  const [uploadOpen, setUploadOpen] = useState(false)
  const [showUploadShortcut, setShowUploadShortcut] = useState(false)
  const uploadRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = uploadRef.current
    if (!unlocked || !element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowUploadShortcut(!entry.isIntersecting && entry.boundingClientRect.top < 0)
      },
      { rootMargin: '-64px 0px 0px 0px', threshold: 0 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [unlocked])

  if (!unlocked) {
    return (
      <div className="wp-locked">
        <p>{lockedMessage}</p>
      </div>
    )
  }

  return (
    <div className="wp-shell">
      <section ref={uploadRef} className="wp-upload" aria-labelledby="wp-upload-heading">
        <PhotoUpload
          title={gallery.uploadTitle}
          badge={gallery.uploadBadge}
          labels={labels}
          open={uploadOpen}
          onOpenChange={setUploadOpen}
          onUploaded={() => setVersion((value) => value + 1)}
        />
      </section>
      <PhotoGrid gallery={gallery} refreshKey={version} />
      {showUploadShortcut && (
        <button
          type="button"
          className="wp-upload-shortcut"
          onClick={() => {
            setUploadOpen(true)
            uploadRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
            uploadRef.current
              ?.querySelector<HTMLButtonElement>('.wp-compose__toggle')
              ?.focus({ preventScroll: true })
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 16V4" />
            <path d="m7 9 5-5 5 5" />
            <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
          </svg>
          {gallery.uploadTitle}
        </button>
      )}
    </div>
  )
}

export function PhotoUpload({
  title,
  badge,
  labels,
  onUploaded,
  open: controlledOpen,
  onOpenChange,
}: {
  title: string
  badge: string
  labels: UploadLabels
  onUploaded?: () => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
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
        onClick={() => {
          setInternalOpen(!open)
          onOpenChange?.(!open)
        }}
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
          <div className="wp-compose__success">
            <p className="wp-compose__status wp-compose__status--ok" role="status" aria-live="polite">
              {labels.success}
            </p>
            <Button type="button" variant="ghost" className="min-h-12 w-full sm:w-auto" onClick={() => setStatus('idle')}>
              {labels.uploadMore}
            </Button>
          </div>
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

type PhotoPage = {
  photos: Photo[]
  page: number
  total: number
  totalPages: number
}

function PhotoGrid({ gallery, refreshKey }: { gallery: GalleryLabels; refreshKey: number }) {
  const [selection, setSelection] = useState({ page: 1, version: refreshKey, synced: false })
  const [photos, setPhotos] = useState<Photo[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [lightboxLoading, setLightboxLoading] = useState(false)
  const [lightboxError, setLightboxError] = useState<-1 | 1 | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const pageCache = useRef(new Map<number, Promise<PhotoPage>>())
  const navigationToken = useRef(0)
  const navigationPending = useRef(false)
  const lightboxChangedPage = useRef(false)
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  if (selection.version !== refreshKey) {
    setSelection({ page: 1, version: refreshKey, synced: false })
    setActiveIndex(null)
  }
  const page = selection.version !== refreshKey ? 1 : selection.page
  const synced = selection.version === refreshKey && selection.synced

  useEffect(() => {
    if (synced) return
    pageCache.current.clear()
    const controller = new AbortController()
    setLoading(true)
    setError(false)
    void (async () => {
      try {
        const res = await fetch(`/api/photos?page=${page}`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!res.ok) throw new Error('Could not load photos')
        const data = (await res.json()) as {
          photos?: Photo[]
          page?: number
          total?: number
          totalPages?: number
        }
        if (controller.signal.aborted) return
        setPhotos(data.photos ?? [])
        setTotal(data.total ?? 0)
        setTotalPages(data.totalPages ?? 0)
        setCurrentPage(data.page ?? 1)
      } catch {
        if (!controller.signal.aborted) {
          setPhotos([])
          setError(true)
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })()
    return () => controller.abort()
  }, [page, refreshKey, retry, synced])

  function loadAdjacentPage(requestedPage: number): Promise<PhotoPage> {
    const cached = pageCache.current.get(requestedPage)
    if (cached) return cached
    const cache = pageCache.current
    const request = (async () => {
      const res = await fetch(`/api/photos?page=${requestedPage}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Could not load photos')
      const data = (await res.json()) as Partial<PhotoPage>
      if (!data.photos?.length) throw new Error('No photos on requested page')
      return {
        photos: data.photos,
        page: data.page ?? requestedPage,
        total: data.total ?? data.photos.length,
        totalPages: data.totalPages ?? requestedPage,
      }
    })()
    cache.set(requestedPage, request)
    request.catch(() => {
      if (cache.get(requestedPage) === request) cache.delete(requestedPage)
    })
    return request
  }

  function cancelLightboxNavigation() {
    navigationToken.current += 1
    navigationPending.current = false
    setLightboxLoading(false)
    setLightboxError(null)
  }

  useEffect(() => {
    return () => {
      navigationToken.current += 1
      navigationPending.current = false
    }
  }, [refreshKey])

  function goToPage(nextPage: number) {
    if (loading || nextPage < 1 || nextPage > totalPages || nextPage === currentPage) return
    cancelLightboxNavigation()
    setActiveIndex(null)
    setSelection({ page: nextPage, version: refreshKey, synced: false })
    sectionRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
  }

  async function navigateLightbox(direction: -1 | 1) {
    if (activeIndex === null || navigationPending.current) return
    const nextIndex = activeIndex + direction
    if (nextIndex >= 0 && nextIndex < photos.length) {
      setLightboxError(null)
      setActiveIndex(nextIndex)
      return
    }

    const nextPage = currentPage + direction
    if (nextPage < 1 || nextPage > totalPages) return

    const token = ++navigationToken.current
    navigationPending.current = true
    setLightboxLoading(true)
    setLightboxError(null)
    try {
      const data = await loadAdjacentPage(nextPage)
      if (token !== navigationToken.current) return
      setPhotos(data.photos)
      setTotal(data.total)
      setTotalPages(data.totalPages)
      setCurrentPage(data.page)
      setActiveIndex(direction === 1 ? 0 : data.photos.length - 1)
      setSelection({ page: data.page, version: refreshKey, synced: true })
      lightboxChangedPage.current = true
    } catch {
      if (token === navigationToken.current) setLightboxError(direction)
    } finally {
      if (token === navigationToken.current) {
        navigationPending.current = false
        setLightboxLoading(false)
      }
    }
  }

  function closeLightbox() {
    cancelLightboxNavigation()
    const index = activeIndex
    setActiveIndex(null)
    if (lightboxChangedPage.current && index !== null) {
      lightboxChangedPage.current = false
      requestAnimationFrame(() => {
        const items = sectionRef.current?.querySelectorAll<HTMLButtonElement>('.wp-grid__item')
        const item = items?.[index]
        item?.scrollIntoView({ behavior: 'instant', block: 'center' })
        item?.focus({ preventScroll: true })
      })
    }
  }

  useEffect(() => {
    if (activeIndex === null || loading) return
    const adjacent: number[] = []
    if (activeIndex >= photos.length - 3 && currentPage < totalPages) adjacent.push(currentPage + 1)
    if (activeIndex <= 2 && currentPage > 1) adjacent.push(currentPage - 1)
    for (const adjacentPage of adjacent) {
      void loadAdjacentPage(adjacentPage)
        .then((data) => {
          const photo = adjacentPage > currentPage ? data.photos[0] : data.photos[data.photos.length - 1]
          if (photo?.url) {
            const image = new Image()
            image.src = photo.url
          }
        })
        .catch(() => {})
    }
    // loadAdjacentPage only reads the cache ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, photos.length, currentPage, totalPages, loading])

  useEffect(() => {
    if (activeIndex === null) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        void navigateLightbox(event.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const active = activeIndex !== null ? photos[activeIndex] : null
  const activeDownload = active?.url
    ? getPhotoDownload({ id: active.id, url: active.url }, gallery.lang)
    : null
  const pages: (number | string)[] = []
  const visible = new Set<number>([1, totalPages, currentPage])
  if (currentPage <= 3) {
    for (let n = 1; n <= Math.min(4, totalPages); n++) visible.add(n)
  } else if (currentPage >= totalPages - 2) {
    for (let n = Math.max(1, totalPages - 3); n <= totalPages; n++) visible.add(n)
  } else {
    visible.add(currentPage - 1)
    visible.add(currentPage + 1)
  }
  const sortedPages = [...visible].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b)
  sortedPages.forEach((n, index) => {
    const previous = sortedPages[index - 1]
    if (previous !== undefined && n - previous === 2) pages.push(previous + 1)
    else if (previous !== undefined && n - previous > 2) pages.push(`gap-${n}`)
    pages.push(n)
  })

  return (
    <section
      ref={sectionRef}
      className="wp-gallery"
      aria-labelledby="wp-gallery-heading"
      aria-busy={loading}
    >
      <div className="wp-gallery__head">
        <h2 id="wp-gallery-heading" className="wp-gallery__title">
          {gallery.title}
        </h2>
        <p className="wp-gallery__lead">{gallery.intro}</p>
      </div>

      {loading ? (
        <>
          <p className="sr-only" role="status">
            {gallery.galleryLoading}
          </p>
          <div className="wp-grid" aria-hidden="true">
            {Array.from({ length: PHOTOS_PER_PAGE }, (_, index) => (
              <div key={index} className="wp-grid__item wp-grid__skeleton" />
            ))}
          </div>
        </>
      ) : error ? (
        <div className="wp-empty" role="alert">
          <p>{gallery.galleryError}</p>
          <Button type="button" variant="outline" onClick={() => setRetry((value) => value + 1)}>
            {gallery.retry}
          </Button>
        </div>
      ) : !photos.length ? (
        <p className="wp-empty" role="status">
          {gallery.empty}
        </p>
      ) : (
        <>
          <JustifiedPhotoGrid
            photos={photos}
            onOpen={(index) => {
              cancelLightboxNavigation()
              lightboxChangedPage.current = false
              setActiveIndex(index)
            }}
            label={(index) => `${gallery.title} ${(currentPage - 1) * PHOTOS_PER_PAGE + index + 1}`}
          />

          <nav className="wp-pagination" aria-label={gallery.pagination}>
            <p className="wp-pagination__summary" aria-live="polite">
              {gallery.photoRange
                .replace('{from}', String((currentPage - 1) * PHOTOS_PER_PAGE + 1))
                .replace(
                  '{to}',
                  String((currentPage - 1) * PHOTOS_PER_PAGE + photos.length),
                )
                .replace('{total}', String(total))}
            </p>
            {totalPages > 1 && (
              <>
                <div className="wp-pagination__pages">
                  {pages.map((item) =>
                    typeof item === 'number' ? (
                      <button
                        key={item}
                        type="button"
                        className="wp-pagination__button"
                        aria-label={gallery.pageLabel.replace('{page}', String(item))}
                        aria-current={item === currentPage ? 'page' : undefined}
                        onClick={() => goToPage(item)}
                      >
                        {item}
                      </button>
                    ) : (
                      <span key={item} className="wp-pagination__gap" aria-hidden="true">
                        …
                      </span>
                    ),
                  )}
                </div>
                <div className="wp-pagination__controls">
                  <button
                    type="button"
                    className="wp-pagination__button wp-pagination__step"
                    disabled={currentPage <= 1}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    <span aria-hidden="true">←</span> {gallery.pagePrevious}
                  </button>
                  <span className="wp-pagination__status">
                    {gallery.pageStatus
                      .replace('{page}', String(currentPage))
                      .replace('{total}', String(totalPages))}
                  </span>
                  <button
                    type="button"
                    className="wp-pagination__button wp-pagination__step"
                    disabled={currentPage >= totalPages}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    {gallery.pageNext} <span aria-hidden="true">→</span>
                  </button>
                </div>
              </>
            )}
          </nav>

          <Dialog
            open={Boolean(active)}
            onOpenChange={(open) => {
              if (!open) closeLightbox()
            }}
            title={gallery.title}
            className="wp-lightbox"
            actions={
              activeDownload && (
                <a
                  href={activeDownload.url}
                  download={activeDownload.filename}
                  className="wp-lightbox__download"
                  aria-label={gallery.download}
                  title={gallery.download}
                >
                  <Download className="size-5" strokeWidth={1.6} aria-hidden="true" />
                </a>
              )
            }
          >
            {active?.url && (
              <>
                <img
                  src={active.url}
                  alt=""
                  className="wp-lightbox__image max-h-[65dvh] w-full object-contain"
                  onTouchStart={(event) => {
                    if (event.touches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1.01) {
                      touchStart.current = null
                      return
                    }
                    touchStart.current = {
                      x: event.touches[0].clientX,
                      y: event.touches[0].clientY,
                    }
                  }}
                  onTouchCancel={() => {
                    touchStart.current = null
                  }}
                  onTouchEnd={(event) => {
                    const start = touchStart.current
                    touchStart.current = null
                    if (!start || event.touches.length > 0) return
                    const end = event.changedTouches[0]
                    if (!end) return
                    const dx = end.clientX - start.x
                    const dy = end.clientY - start.y
                    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                      void navigateLightbox(dx < 0 ? 1 : -1)
                    }
                  }}
                />
                {(total > 1 || photos.length > 1) && (
                  <div className="wp-lightbox__controls" aria-busy={lightboxLoading}>
                    <button
                      type="button"
                      className="wp-pagination__button"
                      aria-label={gallery.prev}
                      disabled={currentPage === 1 && activeIndex === 0}
                      aria-disabled={lightboxLoading || undefined}
                      onClick={() => void navigateLightbox(-1)}
                    >
                      ←
                    </button>
                    <span aria-live="polite" aria-atomic="true">
                      {(currentPage - 1) * PHOTOS_PER_PAGE + (activeIndex ?? 0) + 1} /{' '}
                      {Math.max(total, (currentPage - 1) * PHOTOS_PER_PAGE + photos.length)}
                    </span>
                    <button
                      type="button"
                      className="wp-pagination__button"
                      aria-label={gallery.next}
                      disabled={activeIndex === photos.length - 1 && currentPage >= totalPages}
                      aria-disabled={lightboxLoading || undefined}
                      onClick={() => void navigateLightbox(1)}
                    >
                      →
                    </button>
                  </div>
                )}
                {lightboxLoading && (
                  <p className="wp-lightbox__status" role="status">
                    {gallery.galleryLoading}
                  </p>
                )}
                {lightboxError !== null && (
                  <div className="wp-lightbox__status" role="alert">
                    <p>{gallery.galleryError}</p>
                    <button
                      type="button"
                      className="wp-pagination__button"
                      onClick={() => void navigateLightbox(lightboxError)}
                    >
                      {gallery.retry}
                    </button>
                  </div>
                )}
              </>
            )}
          </Dialog>
        </>
      )}
    </section>
  )
}
