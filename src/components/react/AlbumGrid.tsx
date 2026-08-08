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
  variant = 'photo',
}: {
  photos: AlbumGridPhoto[]
  emptyLabel: string
  playErrorLabel?: string
  variant?: 'photo' | 'video'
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
    return (
      <p className="album-empty" role="status">
        {emptyLabel}
      </p>
    )
  }

  const isVideoGrid = variant === 'video'

  return (
    <>
      <div className={isVideoGrid ? 'album-video-grid' : 'album-photo-grid'}>
        {photos.map((photo) => {
          const isVideo = photo.media_type === 'video'
          const failed = Boolean(failedIds[photo.id])

          if (isVideo) {
            return (
              <figure key={photo.id} className="album-video-card">
                <div className="album-video-card__screen">
                  <video
                    className="album-video-card__player"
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
                  <figcaption className="album-video-card__caption">
                    {photo.caption && <p>{photo.caption}</p>}
                    {failed && <p className="album-video-card__error">{playErrorLabel}</p>}
                  </figcaption>
                )}
              </figure>
            )
          }

          return (
            <button
              key={photo.id}
              type="button"
              className="album-frame"
              onClick={() => setActive(photo)}
            >
              <span className="album-frame__media">
                {failed ? (
                  <span className="album-frame__fallback">Image could not be loaded</span>
                ) : (
                  <img
                    src={photo.url}
                    alt={photo.caption || ''}
                    className="album-frame__img"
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
              </span>
              {photo.caption && <span className="album-frame__caption">{photo.caption}</span>}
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

      <style>{`
        .album-empty {
          margin: 0;
          padding: 2.5rem 1.25rem;
          text-align: center;
          font-size: 1rem;
          line-height: 1.55;
          color: var(--color-ink-muted);
          border-radius: 1.25rem;
          border: 1px dashed color-mix(in srgb, var(--color-gold-soft) 45%, var(--color-line));
          background: color-mix(in srgb, var(--color-paper-warm) 88%, white);
        }

        .album-photo-grid {
          columns: 1;
          column-gap: 1.35rem;
        }

        @media (min-width: 640px) {
          .album-photo-grid {
            columns: 2;
          }
        }

        @media (min-width: 1024px) {
          .album-photo-grid {
            columns: 3;
          }
        }

        /* Style B — Thin Gold Line */
        .album-frame {
          display: block;
          width: 100%;
          margin: 0 0 1.35rem;
          break-inside: avoid;
          padding: 0.85rem;
          border: none;
          border-radius: 0.65rem;
          background: linear-gradient(180deg, #fbf8f2, #f3ebe0);
          box-shadow:
            inset 0 0 0 1px color-mix(in srgb, var(--color-gold-soft) 55%, transparent),
            0 12px 26px -18px rgba(42, 36, 28, 0.45);
          cursor: pointer;
          text-align: left;
          transition:
            transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
            box-shadow 240ms ease;
        }

        .album-frame:hover,
        .album-frame:focus-visible {
          transform: translateY(-3px);
          box-shadow:
            inset 0 0 0 1px color-mix(in srgb, var(--color-gold) 55%, transparent),
            0 18px 32px -16px rgba(42, 36, 28, 0.5);
        }

        .album-frame:focus-visible {
          outline: 2px solid var(--color-sage);
          outline-offset: 3px;
        }

        .album-frame__media {
          display: block;
          overflow: hidden;
          border-radius: 0.25rem;
          box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-gold) 40%, transparent);
          background: color-mix(in srgb, var(--color-line) 35%, white);
        }

        .album-frame__img {
          display: block;
          width: 100%;
          object-fit: cover;
        }

        .album-frame__fallback {
          display: flex;
          min-height: 12rem;
          align-items: center;
          justify-content: center;
          padding: 1rem;
          text-align: center;
          font-size: 0.875rem;
          color: var(--color-ink-muted);
        }

        .album-frame__caption {
          display: block;
          margin-top: 0.7rem;
          text-align: center;
          font-family: var(--font-display), Georgia, serif;
          font-size: 0.9rem;
          line-height: 1.4;
          color: var(--color-gold);
        }

        .album-video-grid {
          display: grid;
          gap: 1.25rem;
          grid-template-columns: 1fr;
        }

        @media (min-width: 768px) {
          .album-video-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        .album-video-card {
          margin: 0;
          overflow: hidden;
          border-radius: 1rem;
          border: 1px solid color-mix(in srgb, var(--color-sage) 22%, var(--color-line));
          background: linear-gradient(180deg, #faf8f4 0%, #f3efe8 100%);
          box-shadow: 0 12px 28px -20px rgba(42, 36, 28, 0.55);
        }

        .album-video-card__screen {
          aspect-ratio: 16 / 9;
          background: #111;
        }

        .album-video-card__player {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .album-video-card__caption {
          padding: 0.85rem 1rem 1rem;
        }

        .album-video-card__caption p {
          margin: 0;
          font-size: 0.92rem;
          line-height: 1.45;
          color: var(--color-ink);
        }

        .album-video-card__error {
          margin-top: 0.35rem !important;
          color: #b42318 !important;
        }

        @media (prefers-reduced-motion: reduce) {
          .album-frame {
            transition: box-shadow 200ms ease;
          }

          .album-frame:hover,
          .album-frame:focus-visible {
            transform: none;
          }
        }
      `}</style>
    </>
  )
}
