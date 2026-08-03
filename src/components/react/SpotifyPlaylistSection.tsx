import { useEffect, useRef, useState } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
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

      <div className="grid gap-10 lg:grid-cols-2">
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

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="spotify-search">{labels.search}</Label>
            <Input
              id="spotify-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.searchPlaceholder}
              autoComplete="off"
              disabled={!canAdd}
            />
          </div>

          {!canAdd && <p className="text-sm text-ink-muted">{labels.unavailable}</p>}

          {searchStatus === 'loading' && <p className="text-sm text-ink-muted">{labels.searching}</p>}
          {searchStatus === 'ready' && results.length === 0 && (
            <p className="text-sm text-ink-muted">{labels.noResults}</p>
          )}

          {results.length > 0 && (
            <ul className="max-h-96 overflow-auto rounded-xl border border-line bg-white divide-y divide-line">
              {results.map((track) => (
                <li key={track.id} className="flex items-center gap-3 px-3 py-2.5">
                  {track.imageUrl ? (
                    <img src={track.imageUrl} alt="" className="h-12 w-12 rounded-md object-cover" />
                  ) : (
                    <div className="h-12 w-12 rounded-md bg-line/50" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{track.name}</p>
                    <p className="truncate text-sm text-ink-muted">{track.artists}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!canAdd || pendingId === track.id}
                    onClick={() => addTrack(track)}
                  >
                    {pendingId === track.id ? labels.adding : labels.add}
                  </Button>
                </li>
              ))}
            </ul>
          )}

          {feedback && (
            <p className={`text-sm ${feedback.type === 'ok' ? 'text-sage-dark' : 'text-red-700'}`}>
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
