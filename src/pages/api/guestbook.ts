import type { APIRoute } from 'astro'
import { createServerSupabase } from '@/lib/supabase-server'

export const GET: APIRoute = async () => {
  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ entries: [] }), { status: 200 })
  }

  const { data, error } = await supabase
    .from('guestbook_entries')
    .select('id, name, message, type, created_at, spotify_track_id, spotify_url')
    .eq('approved', true)
    .order('created_at', { ascending: false })

  if (error) {
    // Fallback if Spotify columns are not migrated yet
    const fallback = await supabase
      .from('guestbook_entries')
      .select('id, name, message, type, created_at')
      .eq('approved', true)
      .order('created_at', { ascending: false })
    if (fallback.error) {
      return new Response(JSON.stringify({ error: fallback.error.message }), { status: 500 })
    }
    return new Response(JSON.stringify({ entries: fallback.data ?? [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ entries: data ?? [] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

export const POST: APIRoute = async ({ request }) => {
  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 })
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid' }), { status: 400 })
  }

  const name = String(body.name || '').trim()
  const message = String(body.message || '').trim()
  const type = body.type === 'song_wish' ? 'song_wish' : 'comment'
  const spotifyTrackId = String(body.spotify_track_id || '').trim() || null
  const spotifyUrl = String(body.spotify_url || '').trim() || null

  if (!name || !message) {
    return new Response(JSON.stringify({ error: 'missing fields' }), { status: 400 })
  }

  const base = {
    name,
    message,
    type,
    approved: false as const,
  }

  let { error } = await supabase.from('guestbook_entries').insert({
    ...base,
    spotify_track_id: type === 'song_wish' ? spotifyTrackId : null,
    spotify_url: type === 'song_wish' ? spotifyUrl : null,
  })

  // Older DBs without Spotify columns still accept the wish as plain text.
  if (error && (spotifyTrackId || spotifyUrl)) {
    const retry = await supabase.from('guestbook_entries').insert(base)
    error = retry.error
  }

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 201 })
}
