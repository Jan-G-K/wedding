import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from './ui/button'
import { SpotifyEmbed, type SpotifyEmbedHandle } from './SpotifyEmbed'
import type { SpotifyTrack } from '@/lib/spotify'

type Labels = {
  title: string
  body: string
  search: string
  searchPlaceholder: string
  searching: string
  noResults: string
  add: string
  adding: string
  added: string
  addError: string
  addForbidden: string
  addMissingScope: string
  addDuplicate: string
  unavailable: string
  openPlaylist: string
}

const TRACK_EMBED_HEIGHT = 80

function trackEmbedUrl(trackId: string) {
  return `https://open.spotify.com/embed/track/${trackId}?utm_source=generator`
}

export function SpotifyPlaylistSection({
  labels,
  embedUrl,
  openUrl,
  playlistName,
  canAdd,
}: {
  labels: Labels
  embedUrl: string | null
  openUrl: string | null
  playlistName: string
  canAdd: boolean
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SpotifyTrack[]>([])
  const [searchStatus, setSearchStatus] = useState<'idle' | 'loading' | 'ready' | 'error' | 'unavailable'>(
    'idle',
  )
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const debounceRef = useRef<number | null>(null)
  const embedRef = useRef<SpotifyEmbedHandle>(null)
  const refreshTimerRef = useRef<number | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  function showToast(text: string) {
    setToast(text)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200)
  }

  function scheduleEmbedRefresh() {
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current)
    // Give Spotify a moment to propagate the new playlist snapshot before reloading the embed.
    refreshTimerRef.current = window.setTimeout(() => {
      embedRef.current?.refreshIfIdle()
    }, 1800)
  }

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setSearchStatus('idle')
      return
    }

    setSearchStatus('loading')
    debounceRef.current = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/spotify/search?q=${encodeURIComponent(q)}`)
        if (res.status === 503) {
          setSearchStatus('unavailable')
          setResults([])
          return
        }
        if (!res.ok) {
          setSearchStatus('error')
          setResults([])
          return
        }
        const data = (await res.json()) as { tracks?: SpotifyTrack[] }
        setResults(data.tracks || [])
        setSearchStatus('ready')
      } catch {
        setSearchStatus('error')
        setResults([])
      }
    }, 350)

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
  }, [query])

  async function addTrack(track: SpotifyTrack) {
    if (!canAdd) {
      setFeedback({ type: 'err', text: labels.unavailable })
      return
    }
    setPendingId(track.id)
    setFeedback(null)
    try {
      const res = await fetch('/api/spotify/playlist-add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uri: track.uri }),
      })
      if (!res.ok) {
        let code = 'add_failed'
        try {
          const data = (await res.json()) as { error?: string }
          code = data.error || code
        } catch {
          // ignore
        }
        const text =
          code === 'not_owner' || code === 'forbidden'
            ? labels.addForbidden
            : code === 'missing_scope'
              ? labels.addMissingScope
              : code === 'duplicate'
                ? labels.addDuplicate
                : labels.addError
        if (code === 'duplicate') {
          showToast(labels.addDuplicate)
        }
        setFeedback({ type: 'err', text })
        return
      }
      setFeedback({
        type: 'ok',
        text: `${labels.added}: ${track.name} — ${track.artists}`,
      })
      setQuery('')
      setResults([])
      setSearchStatus('idle')
      scheduleEmbedRefresh()
    } catch {
      setFeedback({ type: 'err', text: labels.addError })
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div className="space-y-8">
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 max-w-sm -translate-x-1/2 rounded-xl border border-line bg-paper-warm px-4 py-3 text-center text-sm text-ink shadow-lg"
        >
          {toast}
        </div>
      )}
      <div>
        <h2 className="font-display text-3xl text-ink md:text-4xl">{labels.title}</h2>
        <p className="mt-3 max-w-2xl text-ink-muted">
          {labels.body.replace('{playlist}', playlistName)}
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          {embedUrl ? (
            <SpotifyEmbed ref={embedRef} url={embedUrl} title={playlistName} />
          ) : (
            <div className="rounded-xl border border-line bg-paper-warm px-4 py-10 text-center text-ink-muted">
              {labels.unavailable}
            </div>
          )}
          {openUrl && (
            <a
              href={openUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex text-sm font-medium text-sage underline decoration-line underline-offset-4 hover:text-sage-dark"
            >
              {labels.openPlaylist}
            </a>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-gradient-to-b from-paper-warm/80 to-white shadow-[0_18px_40px_-28px_rgba(28,25,23,0.35)]">
          <div className="border-b border-line/80 px-5 py-4 md:px-6">
            <label htmlFor="spotify-search" className="font-display text-xl text-ink">
              {labels.search}
            </label>
            <div className="relative mt-3">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden
              />
              <input
                id="spotify-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={labels.searchPlaceholder}
                autoComplete="off"
                disabled={!canAdd}
                className="h-12 w-full rounded-xl border border-line bg-white pl-10 pr-4 text-sm text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-sage focus:ring-2 focus:ring-sage/20 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
            {!canAdd && <p className="mt-3 text-sm text-ink-muted">{labels.unavailable}</p>}
          </div>

          <div className="space-y-3 px-4 py-4 md:px-5">
            {searchStatus === 'idle' && canAdd && (
              <p className="px-1 py-6 text-center text-sm text-ink-muted">{labels.searchPlaceholder}</p>
            )}
            {searchStatus === 'loading' && (
              <div className="space-y-3" aria-live="polite" aria-busy="true">
                <p className="px-1 text-sm text-ink-muted">{labels.searching}</p>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-xl bg-line/40"
                    style={{ animationDelay: `${i * 80}ms` }}
                  />
                ))}
              </div>
            )}
            {searchStatus === 'ready' && results.length === 0 && (
              <p className="px-1 py-6 text-center text-sm text-ink-muted">{labels.noResults}</p>
            )}

            {results.length > 0 && (
              <ul className="max-h-[36rem] space-y-3 overflow-auto pr-1">
                {results.map((track, index) => (
                  <li
                    key={track.id}
                    className="overflow-hidden rounded-xl border border-line/80 bg-white/90 shadow-sm transition hover:border-sage/35 hover:shadow-md"
                    style={{
                      animation: 'spotify-result-in 320ms ease both',
                      animationDelay: `${Math.min(index, 6) * 40}ms`,
                    }}
                  >
                    <iframe
                      title={`${track.name} — ${track.artists}`}
                      src={trackEmbedUrl(track.id)}
                      height={TRACK_EMBED_HEIGHT}
                      className="block w-full border-0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-line/70 px-3 py-2.5">
                      <p className="min-w-0 truncate text-xs text-ink-muted">
                        {track.album || track.artists}
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        disabled={!canAdd || pendingId === track.id}
                        onClick={() => addTrack(track)}
                        className="shrink-0 rounded-full px-4"
                      >
                        {pendingId === track.id ? labels.adding : labels.add}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {feedback && (
              <p
                className={`rounded-lg px-3 py-2 text-sm ${
                  feedback.type === 'ok'
                    ? 'bg-sage/10 text-sage-dark'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spotify-result-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
