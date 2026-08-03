import { useState } from 'react'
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
                className="mb-4 overflow-hidden rounded-2xl bg-paper-warm shadow-sm ring-1 ring-line/70"
              >
                <video
                  className="aspect-video w-full bg-black object-contain"
                  src={photo.url}
                  controls
                  playsInline
                  preload="metadata"
                  controlsList="nodownload"
                  onError={() =>
                    setFailedIds((current) => ({
                      ...current,
                      [photo.id]: true,
                    }))
                  }
                />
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
              className="mb-4 block w-full overflow-hidden rounded-2xl bg-paper-warm text-left shadow-sm ring-1 ring-line/70 transition duration-300 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
              onClick={() => setActive(photo)}
            >
              <img
                src={photo.url}
                alt={photo.caption || ''}
                className="w-full object-cover"
                loading="lazy"
              />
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
