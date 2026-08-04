import { useEffect, useRef, useState } from 'react'
import { Check, Search } from 'lucide-react'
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
  addedCount: string
  addError: string
  addForbidden: string
  addMissingScope: string
  addDuplicate: string
  choose: string
  selectedCount: string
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
  headingId,
}: {
  labels: Labels
  embedUrl: string | null
  openUrl: string | null
  playlistName: string
  canAdd: boolean
  headingId?: string
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SpotifyTrack[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [searchStatus, setSearchStatus] = useState<'idle' | 'loading' | 'ready' | 'error' | 'unavailable'>(
    'idle',
  )
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const debounceRef = useRef<number | null>(null)
  const embedRef = useRef<SpotifyEmbedHandle>(null)
  const refreshTimerRef = useRef<number | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const selected = results.filter((track) => selectedIds.includes(track.id))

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
    refreshTimerRef.current = window.setTimeout(() => {
      embedRef.current?.refreshIfIdle()
    }, 1800)
  }

  function toggleTrack(trackId: string) {
    setSelectedIds((current) =>
      current.includes(trackId) ? current.filter((id) => id !== trackId) : [...current, trackId],
    )
  }

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    const q = query.trim()
    if (q.length < 2) {
      setResults([])
      setSelectedIds([])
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
          setSelectedIds([])
          return
        }
        if (!res.ok) {
          setSearchStatus('error')
          setResults([])
          setSelectedIds([])
          return
        }
        const data = (await res.json()) as { tracks?: SpotifyTrack[] }
        const tracks = data.tracks || []
        setResults(tracks)
        setSelectedIds([])
        setSearchStatus('ready')
      } catch {
        setSearchStatus('error')
        setResults([])
        setSelectedIds([])
      }
    }, 350)

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
  }, [query])

  async function addSelected() {
    if (!canAdd) {
      setFeedback({ type: 'err', text: labels.unavailable })
      return
    }
    if (!selected.length) return

    setPending(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/spotify/playlist-add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uris: selected.map((track) => track.uri) }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        added?: number
        skippedDuplicates?: number
      }

      if (!res.ok) {
        const code = data.error || 'add_failed'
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

      const added = data.added || selected.length
      setFeedback({
        type: 'ok',
        text:
          added === 1 && selected.length === 1
            ? `${labels.added}: ${selected[0].name} — ${selected[0].artists}`
            : labels.addedCount.replace('{count}', String(added)),
      })
      if (data.skippedDuplicates) {
        showToast(labels.addDuplicate)
      }
      setQuery('')
      setResults([])
      setSelectedIds([])
      setSearchStatus('idle')
      scheduleEmbedRefresh()
    } catch {
      setFeedback({ type: 'err', text: labels.addError })
    } finally {
      setPending(false)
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
        <h2 id={headingId} className="font-display text-3xl text-ink md:text-4xl">
          {labels.title}
        </h2>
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
                className="h-12 w-full rounded-xl border border-line bg-white pl-10 pr-4 text-base text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-sage focus:ring-2 focus:ring-sage/20 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
            {!canAdd && <p className="mt-3 text-sm text-ink-muted">{labels.unavailable}</p>}
          </div>

          <div className="space-y-3 px-5 py-4 md:px-6">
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
              <div className="space-y-3">
                <ul
                  className="max-h-[28rem] space-y-2.5 overflow-y-auto"
                  role="group"
                  aria-label={labels.choose}
                >
                  {results.map((track, index) => {
                    const isSelected = selectedIds.includes(track.id)
                    return (
                      <li
                        key={track.id}
                        style={{
                          animation: 'spotify-result-in 320ms ease both',
                          animationDelay: `${Math.min(index, 6) * 40}ms`,
                        }}
                        className={`flex items-center gap-3 rounded-xl p-1 transition ${
                          isSelected ? 'bg-sage/10 ring-1 ring-sage/35' : 'hover:bg-paper-warm/80'
                        }`}
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isSelected}
                          onClick={() => toggleTrack(track.id)}
                          disabled={!canAdd}
                          aria-label={`${labels.choose}: ${track.name}`}
                          className="flex size-11 shrink-0 items-center justify-center rounded-full"
                        >
                          <span
                            className={`flex size-6 items-center justify-center rounded-md border-2 transition ${
                              isSelected
                                ? 'border-sage bg-sage text-white'
                                : 'border-ink-muted/40 bg-white'
                            }`}
                          >
                            {isSelected && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}
                          </span>
                        </button>
                        <div className="min-w-0 flex-1 overflow-hidden rounded-lg bg-[#121212]">
                          <iframe
                            title={`${track.name} — ${track.artists}`}
                            src={trackEmbedUrl(track.id)}
                            height={TRACK_EMBED_HEIGHT}
                            className="block w-full border-0"
                            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                            loading="lazy"
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>

                <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    {selected.length > 0 ? (
                      <p className="text-sm font-medium text-ink">
                        {labels.selectedCount.replace('{count}', String(selected.length))}
                      </p>
                    ) : (
                      <p className="text-sm text-ink-muted">{labels.choose}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!canAdd || selected.length === 0 || pending}
                    onClick={addSelected}
                    className="shrink-0 rounded-full px-4"
                  >
                    {pending ? labels.adding : labels.add}
                  </Button>
                </div>
              </div>
            )}

            {feedback && (
              <p
                role={feedback.type === 'ok' ? 'status' : 'alert'}
                aria-live={feedback.type === 'ok' ? 'polite' : 'assertive'}
                className={`rounded-lg px-3 py-2 text-base ${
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
