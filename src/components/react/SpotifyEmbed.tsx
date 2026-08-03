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
  play: () => void
  pause: () => void
  destroy: () => void
  addListener: (event: string, cb: (e?: { data: PlaybackUpdate }) => void) => void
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
  { url: string; title: string; autoplay?: boolean }
>(function SpotifyEmbed({ url, title, autoplay = false }, ref) {
  const hostRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<SpotifyEmbedController | null>(null)
  const playingRef = useRef(false)
  const uriRef = useRef(playlistUriFromEmbedUrl(url))
  const autoplayRef = useRef(autoplay)

  useEffect(() => {
    uriRef.current = playlistUriFromEmbedUrl(url)
  }, [url])

  useEffect(() => {
    autoplayRef.current = autoplay
  }, [autoplay])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let cancelled = false
    let controller: SpotifyEmbedController | null = null

    function mountPlainIframe() {
      if (!hostRef.current) return
      hostRef.current.replaceChildren()
      const iframe = document.createElement('iframe')
      iframe.title = title
      // theme=0 keeps the dark compact player; autoplay is attempted via iFrame API below.
      iframe.src = url
      iframe.style.height = `${EMBED_HEIGHT}px`
      iframe.className = 'w-full rounded-xl border-0'
      iframe.allow =
        'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
      iframe.loading = 'eager'
      hostRef.current.appendChild(iframe)
    }

    mountPlainIframe()

    ensureSpotifyIframeApi()
      .then((api) => {
        if (cancelled || !hostRef.current) return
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
              const { isPaused, isBuffering, position } = event?.data || {}
              playingRef.current = isPaused === false || (Boolean(isBuffering) && (position || 0) > 0)
            })
            created.addListener('ready', () => {
              if (cancelled || !autoplayRef.current) return
              // Browsers may still block this without a prior user gesture.
              window.setTimeout(() => {
                if (cancelled) return
                try {
                  created.play()
                } catch {
                  // ignore autoplay rejection
                }
              }, 250)
            })
          },
        )
      })
      .catch(() => {
        if (cancelled || !hostRef.current) return
        if (!hostRef.current.querySelector('iframe')) mountPlainIframe()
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
