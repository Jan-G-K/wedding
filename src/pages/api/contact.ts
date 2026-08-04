import type { APIRoute } from 'astro'
import { sendContactNotification } from '@/lib/mail'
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

  const fullName = String(body.full_name || body.name || '').trim()
  const message = String(body.message || '').trim()
  const replyTo = String(body.reply_to || body.contact || '').trim()
  const language = String(body.language || 'en').trim().slice(0, 8) || 'en'

  if (!fullName || !message || !replyTo) {
    return new Response(JSON.stringify({ error: 'missing fields' }), { status: 400 })
  }

  if (fullName.length > 200 || replyTo.length > 300 || message.length > 5000) {
    return new Response(JSON.stringify({ error: 'too long' }), { status: 400 })
  }

  const { error } = await supabase.from('contact_messages').insert({
    full_name: fullName,
    message,
    reply_to: replyTo,
    language,
  })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  // Best-effort: never fail the guest submission if mail is misconfigured.
  const mailResult = await sendContactNotification({
    fullName,
    message,
    replyTo,
  })
  if (!mailResult.ok) {
    if (mailResult.partial) {
      console.warn(
        'Contact notification partial',
        { delivered: mailResult.to, error: mailResult.error, results: mailResult.results },
      )
    } else {
      console.error('Contact notification not sent', mailResult.error, mailResult.to, mailResult.results)
    }
  }

  return new Response(JSON.stringify({ ok: true }), { status: 201 })
}
