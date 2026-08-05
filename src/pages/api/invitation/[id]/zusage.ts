import type { APIRoute } from 'astro'
import { upsertZusage } from '@/lib/invitations'

export const POST: APIRoute = async ({ params, request }) => {
  const invitationId = String(params.id || '')

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid' }), { status: 400 })
  }

  const result = await upsertZusage({
    invitationId,
    notAttending: Boolean(body.not_attending),
    attendingCeremony: Boolean(body.attending_ceremony),
    attendingReception: Boolean(body.attending_reception),
    guestCount: Number(body.guest_count || 1),
    dietaryNotes: String(body.dietary_notes || ''),
    message: String(body.message || ''),
    language: String(body.language || 'en'),
  })

  if (!result.ok) {
    const status = result.status || 500
    const code =
      result.error === 'guest_count_exceeds_max' || result.error === 'guest_count_invalid'
        ? 'guest_count_exceeds_max'
        : result.error
    return new Response(JSON.stringify({ error: code }), { status })
  }

  return new Response(JSON.stringify({ ok: true, zusage: result.zusage }), { status: 200 })
}
