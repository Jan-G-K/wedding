import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import { setConnectionPlaylist } from '@/lib/spotify'

export const POST: APIRoute = async ({ request }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  }

  let body: { playlist_id?: string }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid' }), { status: 400 })
  }

  const playlistId = String(body.playlist_id || '').trim()
  if (!playlistId) {
    return new Response(JSON.stringify({ error: 'missing_id' }), { status: 400 })
  }

  const result = await setConnectionPlaylist(playlistId)
  if (!result.ok) {
    const status =
      result.error === 'not_connected' ? 503 : result.error === 'not_owner' ? 403 : 400
    return new Response(JSON.stringify({ error: result.error }), { status })
  }

  return new Response(JSON.stringify({ ok: true, playlist: result.playlist }), { status: 200 })
}
