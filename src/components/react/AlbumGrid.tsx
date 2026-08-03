import { useEffect, useState } from 'react'
import { Dialog } from './Lightbox'

export type AlbumGridPhoto = {
  id: string
  url: string
  caption: string | null
  tags: string[]
  storage_path?: string
  media_type?: 'image' | 'video'
}

export function AlbumGrid({
  photos,
  emptyLabel,
  playErrorLabel = 'This video cannot be played in this browser. Try MP4 (H.264), or open it in Safari.',
}: {
  photos: AlbumGridPhoto[]
  emptyLabel: string
  playErrorLabel?: string
}) {
  const [active, setActive] = useState<AlbumGridPhoto | null>(null)
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({})
  const [readyVideoIds, setReadyVideoIds] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const timers: number[] = []
    for (const photo of photos) {
      if (photo.media_type !== 'video') continue
      const timer = window.setTimeout(() => {
        setFailedIds((current) => {
          if (current[photo.id] || readyVideoIds[photo.id]) return current
          return { ...current, [photo.id]: true }
        })
      }, 12000)
      timers.push(timer)
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [photos, readyVideoIds])

  if (!photos.length) {
    return <p className="text-center text-ink-muted">{emptyLabel}</p>
  }

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {photos.map((photo) => {
          const isVideo = photo.media_type === 'video'
          const failed = Boolean(failedIds[photo.id])

          if (isVideo) {
            return (
              <figure
                key={photo.id}
                className="mb-4 break-inside-avoid overflow-hidden rounded-2xl bg-paper-warm shadow-sm ring-1 ring-line/70"
              >
                <div className="aspect-video bg-black">
                  <video
                    className="h-full w-full object-contain"
                    src={`${photo.url}#t=0.001`}
                    controls
                    playsInline
                    preload="metadata"
                    controlsList="nodownload"
                    onLoadedData={() =>
                      setReadyVideoIds((current) => ({
                        ...current,
                        [photo.id]: true,
                      }))
                    }
                    onError={() =>
                      setFailedIds((current) => ({
                        ...current,
                        [photo.id]: true,
                      }))
                    }
                  />
                </div>
                {(photo.caption || failed) && (
                  <figcaption className="space-y-1 px-3 py-3">
                    {photo.caption && (
                      <p className="text-sm leading-snug text-ink">{photo.caption}</p>
                    )}
                    {failed && <p className="text-sm text-red-700">{playErrorLabel}</p>}
                  </figcaption>
                )}
              </figure>
            )
          }

          return (
            <button
              key={photo.id}
              type="button"
              className="mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-paper-warm text-left shadow-sm ring-1 ring-line/70 transition duration-300 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
              onClick={() => setActive(photo)}
            >
              {failed ? (
                <div className="flex min-h-[220px] items-center justify-center px-4 py-10 text-center text-sm text-ink-muted">
                  Image could not be loaded
                </div>
              ) : (
                <img
                  src={photo.url}
                  alt={photo.caption || ''}
                  className="w-full bg-line/30 object-cover"
                  loading="lazy"
                  decoding="async"
                  onError={() =>
                    setFailedIds((current) => ({
                      ...current,
                      [photo.id]: true,
                    }))
                  }
                />
              )}
              {photo.caption && (
                <div className="px-3 py-3">
                  <p className="text-sm leading-snug text-ink">{photo.caption}</p>
                </div>
              )}
            </button>
          )
        })}
      </div>
      <Dialog
        open={Boolean(active)}
        onOpenChange={(open) => !open && setActive(null)}
        title={active?.caption || ''}
      >
        {active?.url && (
          <img
            src={active.url}
            alt={active.caption || ''}
            className="max-h-[70vh] w-full object-contain"
          />
        )}
      </Dialog>
    </>
  )
}
