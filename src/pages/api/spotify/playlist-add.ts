import type { APIRoute } from 'astro'
import { addTracksToWeddingPlaylist, isPlaylistWriteReady } from '@/lib/spotify'

export const POST: APIRoute = async ({ request }) => {
  if (!(await isPlaylistWriteReady())) {
    return new Response(JSON.stringify({ error: 'not_connected' }), { status: 503 })
  }

  let body: { uri?: string; trackUri?: string; uris?: string[] }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid' }), { status: 400 })
  }

  const uris = [
    ...new Set(
      [
        ...(Array.isArray(body.uris) ? body.uris : []),
        body.uri,
        body.trackUri,
      ]
        .map((uri) => String(uri || '').trim())
        .filter(Boolean),
    ),
  ]

  if (!uris.length) {
    return new Response(JSON.stringify({ error: 'missing_uri' }), { status: 400 })
  }

  const result = await addTracksToWeddingPlaylist(uris)
  if (!result.ok) {
    const status =
      result.error === 'not_connected' || result.error === 'playlist_missing' ? 503 : 400
    return new Response(
      JSON.stringify({
        error: result.error,
        skippedDuplicates: 'skippedDuplicates' in result ? result.skippedDuplicates : 0,
      }),
      { status },
    )
  }

  return new Response(
    JSON.stringify({
      ok: true,
      added: result.added,
      skippedDuplicates: result.skippedDuplicates,
    }),
    { status: 200 },
  )
}
