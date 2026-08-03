import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react'

type SpotifyIFrameAPI = {
  createController: (
    element: HTMLElement,
    options: { uri?: string; url?: string; width?: string | number; height?: string | number },
    callback: (controller: SpotifyEmbedController) => void,
  ) => void
}

type SpotifyEmbedController = {
  loadUri: (uri: string) => void
  loadEntity: (spotifyUriOrUrl: string) => void
  destroy: () => void
  addListener: (event: string, cb: (e: { data: PlaybackUpdate }) => void) => void
  removeListener?: (event: string, cb?: (...args: unknown[]) => void) => void
}

type PlaybackUpdate = {
  isPaused?: boolean
  isBuffering?: boolean
  position?: number
  duration?: number
  playingURI?: string
}

export type SpotifyEmbedHandle = {
  /** Reload playlist contents only when nothing is actively playing. */
  refreshIfIdle: () => boolean
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void
    __spotifyIframeApi?: SpotifyIFrameAPI
    __spotifyIframeApiReadyWaiters?: Array<(api: SpotifyIFrameAPI) => void>
  }
}

function playlistUriFromEmbedUrl(url: string) {
  const match = url.match(/\/(?:embed\/)?(playlist|album|track|episode|show)\/([a-zA-Z0-9]+)/i)
  if (!match) return null
  return `spotify:${match[1].toLowerCase()}:${match[2]}`
}

function ensureSpotifyIframeApi(): Promise<SpotifyIFrameAPI> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('no window'))
  }
  if (window.__spotifyIframeApi) {
    return Promise.resolve(window.__spotifyIframeApi)
  }

  return new Promise((resolve) => {
    const waiters = window.__spotifyIframeApiReadyWaiters || []
    waiters.push(resolve)
    window.__spotifyIframeApiReadyWaiters = waiters

    const prev = window.onSpotifyIframeApiReady
    window.onSpotifyIframeApiReady = (api) => {
      window.__spotifyIframeApi = api
      prev?.(api)
      const pending = window.__spotifyIframeApiReadyWaiters || []
      window.__spotifyIframeApiReadyWaiters = []
      for (const waiter of pending) waiter(api)
    }

    if (!document.querySelector('script[data-spotify-iframe-api]')) {
      const script = document.createElement('script')
      script.src = 'https://open.spotify.com/embed/iframe-api/v1'
      script.async = true
      script.dataset.spotifyIframeApi = 'true'
      document.body.appendChild(script)
    }
  })
}

const EMBED_HEIGHT = 560

export const SpotifyEmbed = forwardRef<
  SpotifyEmbedHandle,
  { url: string; title: string }
>(function SpotifyEmbed({ url, title }, ref) {
  const hostRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<SpotifyEmbedController | null>(null)
  const playingRef = useRef(false)
  const uriRef = useRef(playlistUriFromEmbedUrl(url))

  useEffect(() => {
    uriRef.current = playlistUriFromEmbedUrl(url)
  }, [url])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let cancelled = false
    let controller: SpotifyEmbedController | null = null

    ensureSpotifyIframeApi()
      .then((api) => {
        if (cancelled || !hostRef.current) return
        // createController replaces the element; keep a stable empty host child.
        hostRef.current.replaceChildren()
        const mount = document.createElement('div')
        mount.setAttribute('title', title)
        hostRef.current.appendChild(mount)

        api.createController(
          mount,
          {
            uri: uriRef.current || undefined,
            url: uriRef.current ? undefined : url,
            width: '100%',
            height: EMBED_HEIGHT,
          },
          (created) => {
            if (cancelled) {
              created.destroy()
              return
            }
            controller = created
            controllerRef.current = created
            created.addListener('playback_update', (event) => {
              const { isPaused, isBuffering, position } = event.data || {}
              // Treat as "running" when actively playing or buffering mid-session.
              playingRef.current = isPaused === false || (Boolean(isBuffering) && (position || 0) > 0)
            })
          },
        )
      })
      .catch(() => {
        // Fall back to a plain iframe if the iFrame API fails to load.
        if (cancelled || !hostRef.current) return
        hostRef.current.replaceChildren()
        const iframe = document.createElement('iframe')
        iframe.title = title
        iframe.src = url
        iframe.style.height = `${EMBED_HEIGHT}px`
        iframe.className = 'w-full rounded-xl border-0'
        iframe.allow =
          'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
        iframe.loading = 'lazy'
        hostRef.current.appendChild(iframe)
      })

    return () => {
      cancelled = true
      controller?.destroy()
      controllerRef.current = null
      playingRef.current = false
      if (hostRef.current) hostRef.current.replaceChildren()
    }
  }, [url, title])

  useImperativeHandle(ref, () => ({
    refreshIfIdle() {
      if (playingRef.current) return false
      const controller = controllerRef.current
      const uri = uriRef.current
      if (controller && uri) {
        // Same URI + cache-bust query via loadEntity URL form so Spotify picks up new tracks.
        controller.loadEntity(`https://open.spotify.com/playlist/${uri.split(':').pop()}?t=${Date.now()}`)
        return true
      }
      // Plain-iframe fallback: remount src (unknown playback → only when we never got play state).
      const iframe = hostRef.current?.querySelector('iframe')
      if (iframe) {
        const next = new URL(url, window.location.origin)
        next.searchParams.set('t', String(Date.now()))
        iframe.src = next.toString()
        return true
      }
      return false
    },
  }))

  return (
    <div
      ref={hostRef}
      className="w-full overflow-hidden rounded-xl [&_iframe]:h-full [&_iframe]:w-full [&_iframe]:rounded-xl [&_iframe]:border-0"
      style={{ height: EMBED_HEIGHT }}
      aria-label={title}
    />
  )
})
