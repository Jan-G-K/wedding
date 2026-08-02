import type { APIRoute } from 'astro'
import { createServerSupabase } from '@/lib/supabase-server'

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
  if (!name) {
    return new Response(JSON.stringify({ error: 'name required' }), { status: 400 })
  }

  const { error } = await supabase.from('rsvps').insert({
    name,
    email: String(body.email || '') || null,
    attending_ceremony: Boolean(body.attending_ceremony),
    attending_reception: Boolean(body.attending_reception),
    guest_count: Math.min(20, Math.max(1, Number(body.guest_count) || 1)),
    dietary_notes: String(body.dietary_notes || '') || null,
    message: String(body.message || '') || null,
    language: String(body.language || 'en'),
  })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 201 })
}
