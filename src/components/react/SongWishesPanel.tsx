import { useEffect, useRef, useState } from 'react'
import { Check, Search } from 'lucide-react'
import { Button } from './ui/button'
import { SpotifyEmbed, type SpotifyEmbedHandle } from './SpotifyEmbed'
import type { SpotifyTrack } from '@/lib/spotify'

type Labels = {
  playlistTitle: string
  playlistBody: string
  listenTitle: string
  listenHint: string
  addTitle: string
  addHint: string
  search: string
  searchPlaceholder: string
  searching: string
  noResults: string
  idleHint: string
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

function PlaylistLead({ text, playlistName }: { text: string; playlistName: string }) {
  const index = text.indexOf(playlistName)
  if (index < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, index)}
      <em>{playlistName}</em>
      {text.slice(index + playlistName.length)}
    </>
  )
}

export function SongWishesPanel({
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
        setResults(data.tracks || [])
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
        if (code === 'duplicate') showToast(labels.addDuplicate)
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
      if (data.skippedDuplicates) showToast(labels.addDuplicate)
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
    <>
      {toast && (
        <div className="sw-toast" role="status">
          {toast}
        </div>
      )}

      <section className="sw-section sw-section--compose" aria-labelledby="sw-compose-heading">
        <div className="sw-section__head">
          <p className="sw-section__kicker text-kicker text-sage-dark">{labels.playlistTitle}</p>
          <h2 id="sw-compose-heading" className="sw-section__title">
            {labels.addTitle}
          </h2>
          <p className="sw-section__lead">
            <PlaylistLead text={labels.playlistBody} playlistName={playlistName} />
            {' '}
            {labels.addHint}
          </p>
        </div>

        <div className="sw-compose">
          <div>
            <label htmlFor="spotify-search" className="sw-search-label">
              {labels.search}
            </label>
            <div className="sw-search">
              <Search className="sw-search__icon" aria-hidden />
              <input
                id="spotify-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={labels.searchPlaceholder}
                autoComplete="off"
                disabled={!canAdd}
                className="sw-search__input"
              />
            </div>
          </div>

          {!canAdd && <p className="sw-note">{labels.unavailable}</p>}

          {searchStatus === 'idle' && canAdd && <p className="sw-idle">{labels.idleHint}</p>}

          {searchStatus === 'loading' && (
            <div className="sw-skeleton" aria-live="polite" aria-busy="true">
              <p className="sw-note">{labels.searching}</p>
              {[0, 1, 2].map((i) => (
                <div key={i} className="sw-skeleton__row" style={{ animationDelay: `${i * 90}ms` }} />
              ))}
            </div>
          )}

          {searchStatus === 'ready' && results.length === 0 && (
            <p className="sw-idle">{labels.noResults}</p>
          )}

          {(searchStatus === 'error' || searchStatus === 'unavailable') && (
            <p className="sw-feedback sw-feedback--err" role="alert">
              {searchStatus === 'unavailable' ? labels.unavailable : labels.addError}
            </p>
          )}

          {results.length > 0 && (
            <>
              <ul className="sw-track-list" aria-label={labels.choose}>
                {results.map((track, index) => {
                  const isSelected = selectedIds.includes(track.id)
                  return (
                    <li key={track.id} style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isSelected}
                        disabled={!canAdd}
                        onClick={() => toggleTrack(track.id)}
                        className={`sw-track${isSelected ? ' is-selected' : ''}`}
                        aria-label={`${labels.choose}: ${track.name} — ${track.artists}`}
                      >
                        {track.imageUrl ? (
                          <img
                            src={track.imageUrl}
                            alt=""
                            width={54}
                            height={54}
                            className="sw-track__art"
                            loading="lazy"
                          />
                        ) : (
                          <span className="sw-track__art sw-track__art--empty" aria-hidden />
                        )}
                        <span className="sw-track__meta">
                          <span className="sw-track__name">{track.name}</span>
                          <span className="sw-track__artists">{track.artists}</span>
                        </span>
                        <span className="sw-track__mark" aria-hidden>
                          <Check strokeWidth={3} />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>

              <div className="sw-action">
                <p className="sw-action__copy">
                  {selected.length > 0
                    ? labels.selectedCount.replace('{count}', String(selected.length))
                    : labels.choose}
                </p>
                <Button
                  type="button"
                  size="sm"
                  disabled={!canAdd || selected.length === 0 || pending}
                  onClick={addSelected}
                  className="sw-action__btn"
                >
                  {pending ? labels.adding : labels.add}
                </Button>
              </div>
            </>
          )}

          {feedback && (
            <p
              role={feedback.type === 'ok' ? 'status' : 'alert'}
              aria-live={feedback.type === 'ok' ? 'polite' : 'assertive'}
              className={`sw-feedback ${feedback.type === 'ok' ? 'sw-feedback--ok' : 'sw-feedback--err'}`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </section>

      <section className="sw-section sw-section--listen" aria-labelledby="sw-listen-heading">
        <div className="sw-section__head">
          <p className="sw-section__kicker text-kicker text-sage-dark">{labels.playlistTitle}</p>
          <h2 id="sw-listen-heading" className="sw-section__title">
            {labels.listenTitle}
          </h2>
          <p className="sw-section__lead">{labels.listenHint}</p>
        </div>

        <div className="sw-listen">
          {embedUrl ? (
            <div className="sw-listen__frame">
              <SpotifyEmbed ref={embedRef} url={embedUrl} title={playlistName} />
            </div>
          ) : (
            <p className="sw-listen__empty">{labels.unavailable}</p>
          )}
          {openUrl && (
            <div className="sw-listen__footer">
              <a href={openUrl} target="_blank" rel="noreferrer" className="sw-listen__open">
                {labels.openPlaylist}
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
