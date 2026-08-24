import type { APIRoute } from 'astro'
import { sendGuestbookNotification } from '@/lib/mail'
import { createServerSupabase } from '@/lib/supabase-server'
import { normalizeGuestbookStyle } from '@/lib/guestbook'

export const GET: APIRoute = async () => {
  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ entries: [] }), { status: 200 })
  }

  const { data, error } = await supabase
    .from('guestbook_entries')
    .select(
      'id, name, message, type, created_at, spotify_track_id, spotify_url, style_theme, style_frame, style_font, style_align, style_size',
    )
    .eq('approved', true)
    .order('created_at', { ascending: false })

  if (error) {
    // Fallback if style / Spotify columns are not migrated yet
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
  const style = normalizeGuestbookStyle({
    theme: body.style_theme,
    frame: body.style_frame,
    font: body.style_font,
    align: body.style_align,
    size: body.style_size,
  })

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
    style_theme: type === 'comment' ? style.theme : 'sage',
    style_frame: type === 'comment' ? style.frame : 'soft',
    style_font: type === 'comment' ? style.font : 'playfair',
    style_align: type === 'comment' ? style.align : 'left',
    style_size: type === 'comment' ? style.size : 'standard',
  })

  // Older DBs without style / Spotify columns still accept plain inserts.
  if (error) {
    const retryStyled = await supabase.from('guestbook_entries').insert({
      ...base,
      spotify_track_id: type === 'song_wish' ? spotifyTrackId : null,
      spotify_url: type === 'song_wish' ? spotifyUrl : null,
    })
    if (!retryStyled.error) {
      error = null
    } else if (spotifyTrackId || spotifyUrl) {
      const retryPlain = await supabase.from('guestbook_entries').insert(base)
      error = retryPlain.error
    } else {
      error = retryStyled.error
    }
  }

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  // Best-effort: never fail the guest submission if mail is misconfigured.
  const mailResult = await sendGuestbookNotification({
    name,
    message,
    type,
    spotifyUrl: type === 'song_wish' ? spotifyUrl : null,
  })
  if (!mailResult.ok) {
    if (mailResult.partial) {
      console.warn('Guestbook notification partial', {
        delivered: mailResult.to,
        error: mailResult.error,
        results: mailResult.results,
      })
    } else {
      console.error(
        'Guestbook notification not sent',
        mailResult.error,
        mailResult.to,
        mailResult.results,
      )
    }
  }

  return new Response(JSON.stringify({ ok: true }), { status: 201 })
}
