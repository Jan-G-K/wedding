import type { APIRoute } from 'astro'
import { addTrackToWeddingPlaylist, isPlaylistWriteReady } from '@/lib/spotify'

export const POST: APIRoute = async ({ request }) => {
  if (!(await isPlaylistWriteReady())) {
    return new Response(JSON.stringify({ error: 'not_connected' }), { status: 503 })
  }

  let body: { uri?: string; trackUri?: string }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid' }), { status: 400 })
  }

  const uri = String(body.uri || body.trackUri || '').trim()
  if (!uri) {
    return new Response(JSON.stringify({ error: 'missing_uri' }), { status: 400 })
  }

  const result = await addTrackToWeddingPlaylist(uri)
  if (!result.ok) {
    const status =
      result.error === 'not_connected' || result.error === 'playlist_missing' ? 503 : 400
    return new Response(JSON.stringify({ error: result.error }), { status })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 })
}
