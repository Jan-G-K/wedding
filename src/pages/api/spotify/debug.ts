import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import {
  getCurrentSpotifyUser,
  getUserAccessToken,
  getUserTokenScopes,
  loadSpotifyConnection,
} from '@/lib/spotify'

export const GET: APIRoute = async ({ request }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  }

  const connection = await loadSpotifyConnection()
  const token = await getUserAccessToken()
  const me = token ? await getCurrentSpotifyUser(token) : null
  const tokenScopes = await getUserTokenScopes()

  let playlist: unknown = null
  let playlistStatus: number | null = null
  if (token && connection?.playlist_id) {
    const res = await fetch(
      `https://api.spotify.com/v1/playlists/${connection.playlist_id}?fields=id,name,owner(id,display_name),collaborative,public,snapshot_id`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
    playlistStatus = res.status
    playlist = await res.json().catch(() => null)
  }

  return new Response(
    JSON.stringify(
      {
        hasRefreshToken: Boolean(connection?.refresh_token),
        hasAccessToken: Boolean(token),
        storedUserId: connection?.spotify_user_id,
        storedPlaylistId: connection?.playlist_id,
        storedPlaylistName: connection?.playlist_name,
        me,
        playlistStatus,
        playlist,
        ownerMatch:
          me?.id &&
          typeof playlist === 'object' &&
          playlist &&
          'owner' in playlist &&
          (playlist as { owner?: { id?: string } }).owner?.id === me.id,
        tokenScopes,
        addEndpoint: 'POST /v1/playlists/{id}/items',
      },
      null,
      2,
    ),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )
}
