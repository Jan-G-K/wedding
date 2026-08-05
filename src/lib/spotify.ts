import { createServerSupabase } from './supabase-server'

export type SpotifyTrack = {
  id: string
  name: string
  artists: string
  album: string
  imageUrl: string | null
  url: string
  uri: string
}

export type SpotifyConnection = {
  refresh_token: string
  access_token: string | null
  access_token_expires_at: string | null
  playlist_id: string | null
  playlist_name: string | null
  playlist_uri: string | null
  spotify_user_id: string | null
}

type TokenCache = {
  accessToken: string
  expiresAt: number
}

let appTokenCache: TokenCache | null = null
let userTokenCache: TokenCache | null = null

const PLAYLIST_SCOPES = [
  'playlist-modify-public',
  'playlist-modify-private',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-read-private',
].join(' ')

function env(name: string) {
  return (
    (import.meta.env[name] as string | undefined) ||
    (typeof process !== 'undefined' ? process.env[name] : undefined) ||
    ''
  ).trim()
}

export function getSpotifyCredentials() {
  const clientId = env('SPOTIFY_CLIENT_ID')
  const clientSecret = env('SPOTIFY_CLIENT_SECRET')
  if (!clientId || !clientSecret) return null
  return { clientId, clientSecret }
}

export function isSpotifyConfigured() {
  return Boolean(getSpotifyCredentials())
}

export function getSpotifyRedirectUri(requestUrl?: URL) {
  const configured = env('SPOTIFY_REDIRECT_URI')
  if (configured) return configured.replace(/\/$/, '')

  // Spotify rejects plain http://localhost. Prefer the production HTTPS callback
  // so local admin "Connect" can complete via the deployed app.
  const site = (env('PUBLIC_SITE_URL') || 'https://mafe-jan.vercel.app').replace(/\/$/, '')
  const productionCallback = `${site}/api/spotify/callback`

  if (requestUrl) {
    const host = requestUrl.hostname
    const isLocal = host === 'localhost' || host === '127.0.0.1'
    if (isLocal) return productionCallback
    return `${requestUrl.origin.replace(/\/$/, '')}/api/spotify/callback`
  }

  return productionCallback
}

export function getPreferredPlaylistName() {
  return env('SPOTIFY_PLAYLIST_NAME') || 'Wedding'
}

function basicAuthHeader(clientId: string, clientSecret: string) {
  return `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
}

async function getAppAccessToken(): Promise<string | null> {
  const creds = getSpotifyCredentials()
  if (!creds) return null

  if (appTokenCache && appTokenCache.expiresAt > Date.now() + 30_000) {
    return appTokenCache.accessToken
  }

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: basicAuthHeader(creds.clientId, creds.clientSecret),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
  })
  if (!res.ok) return null

  const data = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!data.access_token) return null

  appTokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  }
  return appTokenCache.accessToken
}

export function getAuthorizeUrl(requestUrl: URL, state?: string) {
  const creds = getSpotifyCredentials()
  if (!creds) return null

  const url = new URL('https://accounts.spotify.com/authorize')
  url.searchParams.set('client_id', creds.clientId)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('redirect_uri', getSpotifyRedirectUri(requestUrl))
  url.searchParams.set('scope', PLAYLIST_SCOPES)
  url.searchParams.set('show_dialog', 'true')
  if (state) url.searchParams.set('state', state)
  return url.toString()
}

export async function exchangeAuthorizationCode(code: string, requestUrl: URL) {
  const creds = getSpotifyCredentials()
  if (!creds) return null

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: basicAuthHeader(creds.clientId, creds.clientSecret),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: getSpotifyRedirectUri(requestUrl),
    }),
  })
  if (!res.ok) return null

  return (await res.json()) as {
    access_token: string
    refresh_token?: string
    expires_in: number
    scope?: string
  }
}

async function refreshUserAccessToken(refreshToken: string) {
  const creds = getSpotifyCredentials()
  if (!creds) return null

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: basicAuthHeader(creds.clientId, creds.clientSecret),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  })
  if (!res.ok) return null

  return (await res.json()) as {
    access_token: string
    refresh_token?: string
    expires_in: number
    scope?: string
  }
}

/** Refresh once and return the granted OAuth scopes (for admin diagnostics). */
export async function getUserTokenScopes(): Promise<string | null> {
  const connection = await loadSpotifyConnection()
  if (!connection?.refresh_token) return null
  const refreshed = await refreshUserAccessToken(connection.refresh_token)
  return refreshed?.scope || null
}

export async function loadSpotifyConnection(): Promise<SpotifyConnection | null> {
  const supabase = createServerSupabase()
  if (supabase) {
    const { data } = await supabase.from('spotify_connection').select('*').eq('id', 1).maybeSingle()
    if (data?.refresh_token) return data as SpotifyConnection
  }

  const refresh = env('SPOTIFY_REFRESH_TOKEN')
  const playlistId = env('SPOTIFY_PLAYLIST_ID')
  if (!refresh) return null

  return {
    refresh_token: refresh,
    access_token: null,
    access_token_expires_at: null,
    playlist_id: playlistId || null,
    playlist_name: getPreferredPlaylistName(),
    playlist_uri: playlistId ? `spotify:playlist:${playlistId}` : null,
    spotify_user_id: null,
  }
}

export async function saveSpotifyConnection(input: {
  refresh_token: string
  access_token?: string | null
  expires_in?: number
  playlist_id?: string | null
  playlist_name?: string | null
  playlist_uri?: string | null
  spotify_user_id?: string | null
}) {
  const supabase = createServerSupabase()
  if (!supabase) return { ok: false as const, error: 'supabase_unavailable' }

  const expiresAt =
    input.expires_in != null
      ? new Date(Date.now() + input.expires_in * 1000).toISOString()
      : null

  const { error } = await supabase.from('spotify_connection').upsert(
    {
      id: 1,
      refresh_token: input.refresh_token,
      access_token: input.access_token || null,
      access_token_expires_at: expiresAt,
      playlist_id: input.playlist_id || null,
      playlist_name: input.playlist_name || null,
      playlist_uri: input.playlist_uri || null,
      spotify_user_id: input.spotify_user_id || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  )

  userTokenCache = null
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function getUserAccessToken(): Promise<string | null> {
  if (userTokenCache && userTokenCache.expiresAt > Date.now() + 30_000) {
    return userTokenCache.accessToken
  }

  const connection = await loadSpotifyConnection()
  if (!connection?.refresh_token) return null

  const expiresAt = connection.access_token_expires_at
    ? new Date(connection.access_token_expires_at).getTime()
    : 0
  if (connection.access_token && expiresAt > Date.now() + 30_000) {
    userTokenCache = { accessToken: connection.access_token, expiresAt }
    return connection.access_token
  }

  const refreshed = await refreshUserAccessToken(connection.refresh_token)
  if (!refreshed?.access_token) return null

  const nextRefresh = refreshed.refresh_token || connection.refresh_token
  await saveSpotifyConnection({
    refresh_token: nextRefresh,
    access_token: refreshed.access_token,
    expires_in: refreshed.expires_in,
    playlist_id: connection.playlist_id,
    playlist_name: connection.playlist_name,
    playlist_uri: connection.playlist_uri,
    spotify_user_id: connection.spotify_user_id,
  })

  userTokenCache = {
    accessToken: refreshed.access_token,
    expiresAt: Date.now() + (refreshed.expires_in || 3600) * 1000,
  }
  return refreshed.access_token
}

export async function getCurrentSpotifyUser(accessToken: string) {
  const res = await fetch('https://api.spotify.com/v1/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) return null
  return (await res.json()) as { id: string; display_name?: string }
}

export type SpotifyPlaylistSummary = {
  id: string
  name: string
  uri: string
  url: string
  ownerId: string | null
  trackCount: number
}

export async function listUserPlaylists(
  accessToken: string,
  ownerId?: string | null,
): Promise<SpotifyPlaylistSummary[]> {
  const playlists: SpotifyPlaylistSummary[] = []
  let offset = 0

  while (offset < 200) {
    const url = new URL('https://api.spotify.com/v1/me/playlists')
    url.searchParams.set('limit', '50')
    url.searchParams.set('offset', String(offset))
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) break

    const data = (await res.json()) as {
      items?: Array<{
        id: string
        name: string
        uri: string
        owner?: { id?: string }
        external_urls?: { spotify?: string }
        tracks?: { total?: number }
      }>
      next?: string | null
    }

    for (const item of data.items || []) {
      if (ownerId && item.owner?.id !== ownerId) continue
      playlists.push({
        id: item.id,
        name: item.name,
        uri: item.uri,
        url: item.external_urls?.spotify || `https://open.spotify.com/playlist/${item.id}`,
        ownerId: item.owner?.id || null,
        trackCount: item.tracks?.total ?? 0,
      })
    }

    if (!data.next) break
    offset += 50
  }

  return playlists
}

export async function setConnectionPlaylist(playlistId: string) {
  const connection = await loadSpotifyConnection()
  if (!connection?.refresh_token) return { ok: false as const, error: 'not_connected' }

  const token = await getUserAccessToken()
  if (!token) return { ok: false as const, error: 'not_connected' }

  const res = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return { ok: false as const, error: 'playlist_not_found' }

  const playlist = (await res.json()) as {
    id: string
    name: string
    uri: string
    owner?: { id?: string }
  }

  if (
    connection.spotify_user_id &&
    playlist.owner?.id &&
    playlist.owner.id !== connection.spotify_user_id
  ) {
    return { ok: false as const, error: 'not_owner' }
  }

  const saved = await saveSpotifyConnection({
    refresh_token: connection.refresh_token,
    playlist_id: playlist.id,
    playlist_name: playlist.name,
    playlist_uri: playlist.uri,
    spotify_user_id: connection.spotify_user_id,
  })

  if (!saved.ok) return { ok: false as const, error: saved.error }
  return {
    ok: true as const,
    playlist: {
      id: playlist.id,
      name: playlist.name,
      uri: playlist.uri,
    },
  }
}

export async function findPlaylistByName(
  accessToken: string,
  name: string,
  ownerId?: string | null,
) {
  const target = name.trim().toLowerCase()
  let offset = 0

  while (offset < 150) {
    const url = new URL('https://api.spotify.com/v1/me/playlists')
    url.searchParams.set('limit', '50')
    url.searchParams.set('offset', String(offset))
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) return null

    const data = (await res.json()) as {
      items?: Array<{
        id: string
        name: string
        uri: string
        collaborative?: boolean
        owner?: { id?: string }
        external_urls?: { spotify?: string }
      }>
      next?: string | null
    }

    const items = data.items || []
    // Prefer a playlist the connected user owns (followed playlists return 403 on add).
    const match = items.find((item) => {
      if (item.name.trim().toLowerCase() !== target) return false
      if (!ownerId) return true
      return item.owner?.id === ownerId
    })

    if (match) {
      return {
        id: match.id,
        name: match.name,
        uri: match.uri,
        ownerId: match.owner?.id || null,
        url: match.external_urls?.spotify || `https://open.spotify.com/playlist/${match.id}`,
      }
    }

    if (!data.next) break
    offset += 50
  }

  return null
}

export function playlistEmbedUrl(playlistId: string) {
  return `https://open.spotify.com/embed/playlist/${playlistId}`
}

export async function getWeddingPlaylistEmbed() {
  const connection = await loadSpotifyConnection()
  const playlistId = connection?.playlist_id || env('SPOTIFY_PLAYLIST_ID')
  if (!playlistId) return null
  return {
    id: playlistId,
    name: connection?.playlist_name || getPreferredPlaylistName(),
    embedUrl: playlistEmbedUrl(playlistId),
    openUrl: `https://open.spotify.com/playlist/${playlistId}`,
  }
}

export async function isPlaylistWriteReady() {
  const connection = await loadSpotifyConnection()
  return Boolean(connection?.refresh_token && (connection.playlist_id || env('SPOTIFY_PLAYLIST_ID')))
}

export async function searchSpotifyTracks(query: string, limit = 8): Promise<SpotifyTrack[]> {
  const q = query.trim()
  if (!q) return []

  const token = await getAppAccessToken()
  if (!token) return []

  const url = new URL('https://api.spotify.com/v1/search')
  url.searchParams.set('q', q)
  url.searchParams.set('type', 'track')
  url.searchParams.set('limit', String(Math.min(Math.max(limit, 1), 10)))
  url.searchParams.set('market', 'DE')

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []

  const data = (await res.json()) as {
    tracks?: {
      items?: Array<{
        id: string
        name: string
        uri: string
        external_urls?: { spotify?: string }
        artists?: Array<{ name: string }>
        album?: {
          name?: string
          images?: Array<{ url: string }>
        }
      }>
    }
  }

  return (data.tracks?.items || []).map((track) => ({
    id: track.id,
    name: track.name,
    artists: (track.artists || []).map((artist) => artist.name).join(', '),
    album: track.album?.name || '',
    imageUrl:
      track.album?.images?.[track.album.images.length - 1]?.url ||
      track.album?.images?.[0]?.url ||
      null,
    url: track.external_urls?.spotify || `https://open.spotify.com/track/${track.id}`,
    uri: track.uri,
  }))
}

export async function getPlaylistTrackUris(playlistId: string, accessToken: string) {
  const uris = new Set<string>()
  let offset = 0

  while (offset < 500) {
    const url = new URL(`https://api.spotify.com/v1/playlists/${playlistId}/items`)
    url.searchParams.set('limit', '50')
    url.searchParams.set('offset', String(offset))

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) return null

    const data = (await res.json()) as {
      items?: Array<{
        item?: { uri?: string; type?: string } | null
        track?: { uri?: string } | null
        uri?: string
      }>
      next?: string | null
    }

    for (const entry of data.items || []) {
      const uri = entry.item?.uri || entry.track?.uri || entry.uri
      if (uri) uris.add(uri)
    }

    if (!data.next) break
    offset += 50
  }

  return uris
}

export async function playlistContainsTrack(playlistId: string, trackUri: string, accessToken: string) {
  const uris = await getPlaylistTrackUris(playlistId, accessToken)
  if (!uris) return null
  return uris.has(trackUri)
}

export async function addTracksToWeddingPlaylist(trackUris: string[]) {
  const uris = [
    ...new Set(
      trackUris
        .map((uri) => uri.trim())
        .filter((uri) => uri.startsWith('spotify:track:')),
    ),
  ]
  if (!uris.length) return { ok: false as const, error: 'invalid_track' }

  const connection = await loadSpotifyConnection()
  const playlistId = connection?.playlist_id || env('SPOTIFY_PLAYLIST_ID')
  if (!playlistId) return { ok: false as const, error: 'playlist_missing' }

  const token = await getUserAccessToken()
  if (!token) return { ok: false as const, error: 'not_connected' }

  const existing = await getPlaylistTrackUris(playlistId, token)
  const toAdd = existing ? uris.filter((uri) => !existing.has(uri)) : uris
  const skippedDuplicates = uris.length - toAdd.length

  if (!toAdd.length) {
    return { ok: false as const, error: 'duplicate', skippedDuplicates }
  }

  // Feb 2026 Web API: /tracks was renamed to /items (old path returns 403 in Dev Mode).
  // Spotify accepts up to 100 uris per request.
  const res = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/items`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ uris: toAdd.slice(0, 100) }),
  })

  if (!res.ok) {
    let message = 'add_failed'
    try {
      const payload = (await res.json()) as { error?: { status?: number; message?: string } }
      const spotifyMessage = payload.error?.message || ''
      if (payload.error?.status === 403) {
        message =
          /scope/i.test(spotifyMessage) || /insufficient/i.test(spotifyMessage)
            ? 'missing_scope'
            : 'forbidden'
      } else if (spotifyMessage) {
        message = spotifyMessage
      }
    } catch {
      // ignore parse errors
    }
    return { ok: false as const, error: message }
  }

  return {
    ok: true as const,
    added: Math.min(toAdd.length, 100),
    skippedDuplicates,
  }
}

export async function addTrackToWeddingPlaylist(trackUri: string) {
  return addTracksToWeddingPlaylist([trackUri])
}

export function formatSpotifyTrackLabel(track: Pick<SpotifyTrack, 'name' | 'artists'>) {
  return `${track.name} — ${track.artists}`
}
