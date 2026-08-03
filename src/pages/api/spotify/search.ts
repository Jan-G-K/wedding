import type { APIRoute } from 'astro'
import { isSpotifyConfigured, searchSpotifyTracks } from '@/lib/spotify'

export const GET: APIRoute = async ({ url }) => {
  if (!isSpotifyConfigured()) {
    return new Response(JSON.stringify({ error: 'unavailable', tracks: [] }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const q = String(url.searchParams.get('q') || '').trim()
  if (q.length < 2) {
    return new Response(JSON.stringify({ tracks: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  try {
    const tracks = await searchSpotifyTracks(q, 8)
    return new Response(JSON.stringify({ tracks }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch {
    return new Response(JSON.stringify({ error: 'search_failed', tracks: [] }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
