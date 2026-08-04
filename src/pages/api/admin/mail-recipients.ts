import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import {
  addMailRecipient,
  deleteMailRecipient,
  listMailRecipients,
  setMailRecipientEnabled,
} from '@/lib/mail-recipients'

export const prerender = false

export const GET: APIRoute = async ({ request }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  }

  const recipients = await listMailRecipients()
  return new Response(JSON.stringify({ recipients }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

export const POST: APIRoute = async ({ request }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  }

  let body: { email?: string; label?: string }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid' }), { status: 400 })
  }

  const result = await addMailRecipient({
    email: String(body.email || ''),
    label: body.label,
  })

  if (!result.ok) {
    const status =
      result.error === 'invalid_email' || result.error === 'duplicate' ? 400 : 500
    return new Response(JSON.stringify({ error: result.error }), { status })
  }

  return new Response(JSON.stringify({ recipient: result.recipient }), {
    status: 201,
    headers: { 'Content-Type': 'application/json' },
  })
}

export const PATCH: APIRoute = async ({ request }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  }

  let body: { id?: string; enabled?: boolean }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid' }), { status: 400 })
  }

  const id = String(body.id || '')
  if (!id || typeof body.enabled !== 'boolean') {
    return new Response(JSON.stringify({ error: 'missing fields' }), { status: 400 })
  }

  const result = await setMailRecipientEnabled(id, body.enabled)
  if (!result.ok) {
    return new Response(JSON.stringify({ error: result.error }), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 })
}

export const DELETE: APIRoute = async ({ request }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  }

  const url = new URL(request.url)
  let id = url.searchParams.get('id') || ''

  if (!id) {
    try {
      const body = (await request.json()) as { id?: string }
      id = String(body.id || '')
    } catch {
      // ignore
    }
  }

  const result = await deleteMailRecipient(id)
  if (!result.ok) {
    const status = result.error === 'missing_id' ? 400 : 500
    return new Response(JSON.stringify({ error: result.error }), { status })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 })
}
