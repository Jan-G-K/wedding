import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { justifyPhotos } from '@/lib/justified-photos'

type Photo = {
  id: string
  url?: string
}

export function JustifiedPhotoGrid({
  photos,
  onOpen,
  label,
}: {
  photos: Photo[]
  onOpen: (index: number) => void
  label: (index: number) => string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [ratios, setRatios] = useState<Record<string, number>>({})
  const [metrics, setMetrics] = useState({ width: 0, gap: 0, frame: 0, viewport: 0 })

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    function measure() {
      if (!container) return
      const style = getComputedStyle(container)
      const item = container.querySelector<HTMLElement>('.wp-grid__item')
      const itemStyle = item ? getComputedStyle(item) : null
      const frame = itemStyle
        ? parseFloat(itemStyle.paddingLeft) +
          parseFloat(itemStyle.paddingRight) +
          parseFloat(itemStyle.borderLeftWidth) +
          parseFloat(itemStyle.borderRightWidth)
        : 0
      const next = {
        width: container.getBoundingClientRect().width,
        gap: parseFloat(style.columnGap) || 0,
        frame,
        viewport: window.innerWidth,
      }
      setMetrics((previous) =>
        previous.width === next.width &&
        previous.gap === next.gap &&
        previous.frame === next.frame &&
        previous.viewport === next.viewport
          ? previous
          : next,
      )
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  const rows = useMemo(
    () =>
      justifyPhotos(
        photos.map((photo) => ratios[photo.url || photo.id] || 0.75),
        metrics.width,
        metrics.gap,
        metrics.frame,
        metrics.viewport,
      ),
    [photos, ratios, metrics],
  )

  function record(photo: Photo, image: HTMLImageElement | null) {
    if (!image || !image.naturalWidth || !image.naturalHeight) return
    const key = photo.url || photo.id
    const ratio = image.naturalWidth / image.naturalHeight
    setRatios((previous) =>
      previous[key] === ratio ? previous : { ...previous, [key]: ratio },
    )
  }

  function renderPhoto(index: number, width?: number) {
    const photo = photos[index]
    return (
      <button
        key={photo.id}
        type="button"
        className="wp-grid__item"
        style={width !== undefined ? { width } : undefined}
        onClick={() => onOpen(index)}
        aria-label={label(index)}
      >
        <img
          ref={(image) => {
            if (image?.complete) record(photo, image)
          }}
          src={photo.url}
          alt=""
          loading="eager"
          decoding="async"
          onLoad={(event) => record(photo, event.currentTarget)}
        />
      </button>
    )
  }

  return (
    <div
      ref={containerRef}
      className={rows.length ? 'wp-grid wp-grid--justified' : 'wp-grid'}
    >
      {rows.length
        ? rows.map((row) => (
            <div className="wp-grid__row" key={photos[row.start].id} style={{ height: row.height }}>
              {row.widths.map((width, offset) => renderPhoto(row.start + offset, width))}
            </div>
          ))
        : photos.map((_, index) => renderPhoto(index))}
    </div>
  )
}
