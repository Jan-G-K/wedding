import type { APIRoute } from 'astro'
import { createServerSupabase } from '@/lib/supabase-server'

export const GET: APIRoute = async () => {
  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ entries: [] }), { status: 200 })
  }

  const { data, error } = await supabase
    .from('guestbook_entries')
    .select('id, name, message, type, created_at')
    .eq('approved', true)
    .order('created_at', { ascending: false })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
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

  if (!name || !message) {
    return new Response(JSON.stringify({ error: 'missing fields' }), { status: 400 })
  }

  const { error } = await supabase.from('guestbook_entries').insert({
    name,
    message,
    type,
    approved: false,
  })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 201 })
}
