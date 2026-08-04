import { createServerSupabase } from '@/lib/supabase-server'
import { absoluteUrl, pathFor, type Lang } from '@/lib/site'
import type { Database } from '@/lib/supabase'

export type Invitation = Database['public']['Tables']['invitations']['Row']
export type Zusage = Database['public']['Tables']['zusagen']['Row']

export type InvitationWithZusage = Invitation & {
  zusage: Zusage | null
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isInvitationId(value: string) {
  return UUID_RE.test(value)
}

export function parseInvitationNames(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function formatInvitationNames(names: string[], lang: Lang = 'en') {
  if (names.length === 0) return ''
  if (names.length === 1) return names[0]
  if (names.length === 2) {
    const joiner = lang === 'de' ? ' und ' : lang === 'es' ? ' y ' : ' & '
    return `${names[0]}${joiner}${names[1]}`
  }
  const head = names.slice(0, -1).join(', ')
  const last = names[names.length - 1]
  const joiner = lang === 'de' ? ' und ' : lang === 'es' ? ' y ' : ', and '
  return `${head}${joiner}${last}`
}

export function invitationPublicPath(lang: Lang, id: string) {
  return pathFor(lang, `invitation/${id}`)
}

export function invitationPublicUrl(lang: Lang, id: string, origin?: string) {
  return absoluteUrl(invitationPublicPath(lang, id), origin)
}

export async function getInvitationWithZusage(
  id: string,
): Promise<InvitationWithZusage | null> {
  if (!isInvitationId(id)) return null
  const supabase = createServerSupabase()
  if (!supabase) return null

  const { data: invitation, error } = await supabase
    .from('invitations')
    .select('id, names, max_guests, created_at, updated_at')
    .eq('id', id)
    .maybeSingle()

  if (error || !invitation) {
    if (error) console.error('getInvitationWithZusage', error.message)
    return null
  }

  const { data: zusage, error: zusageError } = await supabase
    .from('zusagen')
    .select(
      'id, invitation_id, attending_ceremony, attending_reception, guest_count, dietary_notes, message, language, submitted_at, updated_at',
    )
    .eq('invitation_id', id)
    .maybeSingle()

  if (zusageError) {
    console.error('getInvitationWithZusage zusage', zusageError.message)
  }

  return { ...invitation, zusage: zusage || null }
}

export async function listInvitationsWithZusage(): Promise<InvitationWithZusage[]> {
  const supabase = createServerSupabase()
  if (!supabase) return []

  const { data: invitations, error } = await supabase
    .from('invitations')
    .select('id, names, max_guests, created_at, updated_at')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('listInvitationsWithZusage', error.message)
    return []
  }

  const rows = invitations || []
  if (!rows.length) return []

  const ids = rows.map((row) => row.id)
  const { data: zusagen, error: zusageError } = await supabase
    .from('zusagen')
    .select(
      'id, invitation_id, attending_ceremony, attending_reception, guest_count, dietary_notes, message, language, submitted_at, updated_at',
    )
    .in('invitation_id', ids)

  if (zusageError) {
    console.error('listInvitationsWithZusage zusagen', zusageError.message)
  }

  const byInvitation = new Map((zusagen || []).map((z) => [z.invitation_id, z]))
  return rows.map((row) => ({
    ...row,
    zusage: byInvitation.get(row.id) || null,
  }))
}

export async function createInvitation(input: {
  names: string[]
  maxGuests: number
}): Promise<{ ok: true; invitation: InvitationWithZusage } | { ok: false; error: string }> {
  const supabase = createServerSupabase()
  if (!supabase) return { ok: false, error: 'unavailable' }

  const names = input.names.map((n) => n.trim()).filter(Boolean)
  const maxGuests = Math.floor(Number(input.maxGuests))
  if (!names.length) return { ok: false, error: 'names_required' }
  if (!Number.isFinite(maxGuests) || maxGuests < 1) {
    return { ok: false, error: 'max_guests_invalid' }
  }

  const { data: invitation, error } = await supabase
    .from('invitations')
    .insert({ names, max_guests: maxGuests })
    .select('id, names, max_guests, created_at, updated_at')
    .single()

  if (error || !invitation) {
    return { ok: false, error: error?.message || 'create_failed' }
  }

  const { data: zusage, error: zusageError } = await supabase
    .from('zusagen')
    .insert({
      invitation_id: invitation.id,
      guest_count: 1,
    })
    .select(
      'id, invitation_id, attending_ceremony, attending_reception, guest_count, dietary_notes, message, language, submitted_at, updated_at',
    )
    .single()

  if (zusageError || !zusage) {
    await supabase.from('invitations').delete().eq('id', invitation.id)
    return { ok: false, error: zusageError?.message || 'zusage_create_failed' }
  }

  return { ok: true, invitation: { ...invitation, zusage } }
}

export async function deleteInvitation(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isInvitationId(id)) return { ok: false, error: 'missing_id' }
  const supabase = createServerSupabase()
  if (!supabase) return { ok: false, error: 'unavailable' }

  const { error } = await supabase.from('invitations').delete().eq('id', id)
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function upsertZusage(input: {
  invitationId: string
  attendingCeremony: boolean
  attendingReception: boolean
  guestCount: number
  dietaryNotes?: string | null
  message?: string | null
  language: string
}): Promise<{ ok: true; zusage: Zusage } | { ok: false; error: string; status?: number }> {
  if (!isInvitationId(input.invitationId)) {
    return { ok: false, error: 'not_found', status: 404 }
  }

  const supabase = createServerSupabase()
  if (!supabase) return { ok: false, error: 'unavailable', status: 503 }

  const { data: invitation, error: invError } = await supabase
    .from('invitations')
    .select('id, max_guests')
    .eq('id', input.invitationId)
    .maybeSingle()

  if (invError) return { ok: false, error: invError.message, status: 500 }
  if (!invitation) return { ok: false, error: 'not_found', status: 404 }

  const guestCount = Math.floor(Number(input.guestCount) || 1)
  if (!Number.isFinite(guestCount) || guestCount < 1) {
    return { ok: false, error: 'guest_count_invalid', status: 400 }
  }
  if (guestCount > invitation.max_guests) {
    return { ok: false, error: 'guest_count_exceeds_max', status: 400 }
  }

  const now = new Date().toISOString()
  const payload = {
    attending_ceremony: Boolean(input.attendingCeremony),
    attending_reception: Boolean(input.attendingReception),
    guest_count: guestCount,
    dietary_notes: String(input.dietaryNotes || '').trim() || null,
    message: String(input.message || '').trim() || null,
    language: String(input.language || 'en').slice(0, 8) || 'en',
    submitted_at: now,
    updated_at: now,
  }

  const { data: existing } = await supabase
    .from('zusagen')
    .select('id')
    .eq('invitation_id', input.invitationId)
    .maybeSingle()

  const query = existing
    ? supabase.from('zusagen').update(payload).eq('id', existing.id)
    : supabase.from('zusagen').insert({ invitation_id: input.invitationId, ...payload })

  const { data: zusage, error } = await query
    .select(
      'id, invitation_id, attending_ceremony, attending_reception, guest_count, dietary_notes, message, language, submitted_at, updated_at',
    )
    .single()

  if (error || !zusage) {
    return { ok: false, error: error?.message || 'save_failed', status: 500 }
  }

  return { ok: true, zusage }
}
