import { createServerSupabase } from '@/lib/supabase-server'
import { absoluteUrl, pathFor, type Lang } from '@/lib/site'
import type { Database } from '@/lib/supabase'

export type Invitation = Database['public']['Tables']['invitations']['Row']
export type Zusage = Database['public']['Tables']['zusagen']['Row']

export type InvitationWithZusage = Invitation & {
  zusage: Zusage | null
}

const ZUSAGE_SELECT =
  'id, invitation_id, attending_ceremony, attending_reception, not_attending, guest_count, dietary_notes, message, language, submitted_at, updated_at'

export function isZusagePending(zusage: Zusage | null | undefined) {
  return !zusage?.submitted_at
}

export function isZusageDeclined(zusage: Zusage | null | undefined) {
  return Boolean(zusage?.submitted_at && zusage.not_attending)
}

export function isZusageConfirmed(zusage: Zusage | null | undefined) {
  return Boolean(zusage?.submitted_at && !zusage.not_attending)
}

export type InvitationStats = {
  invitationCount: number
  totalMaxGuests: number
  colombiaMaxGuests: number
  otherContinentMaxGuests: number
  totalNamedGuests: number
  colombiaNamedGuests: number
  otherContinentNamedGuests: number
  venueMaxGuests: number
  reservedSeats: number
  guestCapacity: number
  farAwayCount: number
  pendingCount: number
  confirmedCount: number
  declinedCount: number
  respondedCount: number
  confirmedGuestCount: number
  responseRatePercent: number
  confirmationRatePercent: number
  capacityUsedPercent: number
  capacityOpenGuests: number
  ceremonyOnlyGuests: number
  partyOnlyGuests: number
  bothGuests: number
  recentResponsesCount: number
  avgMaxGuestsPerInvitation: number
  avgConfirmedGuests: number
}

const DEFAULT_VENUE_MAX_GUESTS = 50
const DEFAULT_RESERVED_SEATS = 2

export function parseVenueMaxGuests(raw: string | null | undefined) {
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 1) return DEFAULT_VENUE_MAX_GUESTS
  return Math.floor(n)
}

export function parseReservedSeats(raw: string | null | undefined) {
  if (raw == null || String(raw).trim() === '') return DEFAULT_RESERVED_SEATS
  const n = Number(raw)
  if (!Number.isFinite(n) || n < 0) return DEFAULT_RESERVED_SEATS
  return Math.floor(n)
}

export function computeInvitationStats(
  invitations: InvitationWithZusage[],
  options?: { venueMaxGuests?: number; reservedSeats?: number },
): InvitationStats {
  const venueMaxGuests = parseVenueMaxGuests(
    options?.venueMaxGuests != null ? String(options.venueMaxGuests) : null,
  )
  const reservedSeats = Math.min(
    parseReservedSeats(options?.reservedSeats != null ? String(options.reservedSeats) : null),
    venueMaxGuests,
  )
  const guestCapacity = Math.max(0, venueMaxGuests - reservedSeats)
  const invitationCount = invitations.length
  const localInvitations = invitations.filter((item) => !item.comes_from_other_continent)
  const farAwayInvitations = invitations.filter((item) => item.comes_from_other_continent)
  const totalMaxGuests = invitations.reduce((sum, item) => sum + item.max_guests, 0)
  const colombiaMaxGuests = localInvitations.reduce((sum, item) => sum + item.max_guests, 0)
  const otherContinentMaxGuests = farAwayInvitations.reduce((sum, item) => sum + item.max_guests, 0)
  const totalNamedGuests = invitations.reduce((sum, item) => sum + item.names.length, 0)
  const colombiaNamedGuests = localInvitations.reduce((sum, item) => sum + item.names.length, 0)
  const otherContinentNamedGuests = farAwayInvitations.reduce((sum, item) => sum + item.names.length, 0)
  const farAwayCount = farAwayInvitations.length

  const confirmed = invitations.filter((item) => isZusageConfirmed(item.zusage))
  const declined = invitations.filter((item) => isZusageDeclined(item.zusage))
  const pendingCount = invitations.filter((item) => isZusagePending(item.zusage)).length

  const confirmedGuestCount = confirmed.reduce(
    (sum, item) => sum + (item.zusage?.guest_count ?? 0),
    0,
  )

  const ceremonyOnlyGuests = confirmed
    .filter((item) => item.zusage?.attending_ceremony && !item.zusage?.attending_reception)
    .reduce((sum, item) => sum + (item.zusage?.guest_count ?? 0), 0)
  const partyOnlyGuests = confirmed
    .filter((item) => !item.zusage?.attending_ceremony && item.zusage?.attending_reception)
    .reduce((sum, item) => sum + (item.zusage?.guest_count ?? 0), 0)
  const bothGuests = confirmed
    .filter((item) => item.zusage?.attending_ceremony && item.zusage?.attending_reception)
    .reduce((sum, item) => sum + (item.zusage?.guest_count ?? 0), 0)

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const recentResponsesCount = invitations.filter((item) => {
    const submittedAt = item.zusage?.submitted_at
    return submittedAt && new Date(submittedAt).getTime() >= sevenDaysAgo
  }).length

  const respondedCount = confirmed.length + declined.length
  const responseRatePercent = invitationCount
    ? Math.round((respondedCount / invitationCount) * 100)
    : 0
  const confirmationRatePercent = invitationCount
    ? Math.round((confirmed.length / invitationCount) * 100)
    : 0
  const capacityUsedPercent = guestCapacity
    ? Math.round((confirmedGuestCount / guestCapacity) * 100)
    : confirmedGuestCount > 0
      ? 100
      : 0
  const capacityOpenGuests = Math.max(0, guestCapacity - confirmedGuestCount)

  return {
    invitationCount,
    totalMaxGuests,
    colombiaMaxGuests,
    otherContinentMaxGuests,
    totalNamedGuests,
    colombiaNamedGuests,
    otherContinentNamedGuests,
    venueMaxGuests,
    reservedSeats,
    guestCapacity,
    farAwayCount,
    pendingCount,
    confirmedCount: confirmed.length,
    declinedCount: declined.length,
    respondedCount,
    confirmedGuestCount,
    responseRatePercent,
    confirmationRatePercent,
    capacityUsedPercent,
    capacityOpenGuests,
    ceremonyOnlyGuests,
    partyOnlyGuests,
    bothGuests,
    recentResponsesCount,
    avgMaxGuestsPerInvitation: invitationCount ? totalMaxGuests / invitationCount : 0,
    avgConfirmedGuests: confirmed.length ? confirmedGuestCount / confirmed.length : 0,
  }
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

export function parseInvitationNamesList(values: string[]): string[] {
  return values.map((part) => String(part).trim()).filter(Boolean)
}

export function normalizeInvitationNameKey(name: string) {
  return name.trim().toLowerCase()
}

export type InvitationNameLookup = {
  id: string
  names: string[]
  maxGuests: number
  link: string
  status: 'pending' | 'confirmed' | 'declined'
}

export function buildInvitationNameLookupList(
  invitations: InvitationWithZusage[],
  lang: Lang,
  origin?: string,
): InvitationNameLookup[] {
  return invitations.map((item) => ({
    id: item.id,
    names: item.names,
    maxGuests: item.max_guests,
    link: invitationPublicUrl(lang, item.id, origin),
    status: isZusageConfirmed(item.zusage)
      ? 'confirmed'
      : isZusageDeclined(item.zusage)
        ? 'declined'
        : 'pending',
  }))
}

export type InvitationNameDuplicate = {
  name: string
  invitation: InvitationNameLookup
}

export function findInvitationNameDuplicates(
  newNames: string[],
  existing: InvitationNameLookup[],
): InvitationNameDuplicate[] {
  const byKey = new Map<string, InvitationNameLookup>()
  for (const invitation of existing) {
    for (const name of invitation.names) {
      const key = normalizeInvitationNameKey(name)
      if (key && !byKey.has(key)) byKey.set(key, invitation)
    }
  }

  const seen = new Set<string>()
  const duplicates: InvitationNameDuplicate[] = []
  for (const name of newNames) {
    const trimmed = name.trim()
    const key = normalizeInvitationNameKey(trimmed)
    if (!key || seen.has(key)) continue
    const invitation = byKey.get(key)
    if (invitation) {
      seen.add(key)
      duplicates.push({ name: trimmed, invitation })
    }
  }
  return duplicates
}

export type InvitationNameRow = {
  invitation: InvitationWithZusage
  name: string
  isFirstInGroup: boolean
  groupSize: number
}

export function flattenInvitationRows(invitations: InvitationWithZusage[]): InvitationNameRow[] {
  const rows: InvitationNameRow[] = []
  for (const invitation of invitations) {
    const names = invitation.names.length ? invitation.names : ['—']
    names.forEach((name, index) => {
      rows.push({
        invitation,
        name,
        isFirstInGroup: index === 0,
        groupSize: names.length,
      })
    })
  }
  return rows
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

export function invitation2PublicPath(lang: Lang, id: string) {
  return pathFor(lang, `invitation2/${id}`)
}

export function invitation2PublicUrl(lang: Lang, id: string, origin?: string) {
  return absoluteUrl(invitation2PublicPath(lang, id), origin)
}

export function invitation2PdfPublicPath(lang: Lang, id: string) {
  return pathFor(lang, `invitation2/${id}/pdf`)
}

export function invitation2PdfPublicUrl(lang: Lang, id: string, origin?: string) {
  return absoluteUrl(invitation2PdfPublicPath(lang, id), origin)
}

export function invitationQrImageUrl(invitationUrl: string, size = 160) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=12&data=${encodeURIComponent(invitationUrl)}`
}

export function invitationDownloadFilename(names: string[], id: string) {
  const slug =
    names[0]?.replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) ||
    id.slice(0, 8)
  return `invitation-${slug}.png`
}

export function invitationShareLinks(url: string, text: string) {
  const message = text.trim() ? `${text.trim()} ${url}` : url
  const subject = text.trim() || 'Wedding invitation'
  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(message)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    email: `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`,
  }
}

export async function getInvitationWithZusage(
  id: string,
): Promise<InvitationWithZusage | null> {
  if (!isInvitationId(id)) return null
  const supabase = createServerSupabase()
  if (!supabase) return null

  const { data: invitation, error } = await supabase
    .from('invitations')
    .select('id, names, max_guests, comes_from_other_continent, created_at, updated_at')
    .eq('id', id)
    .maybeSingle()

  if (error || !invitation) {
    if (error) console.error('getInvitationWithZusage', error.message)
    return null
  }

  const { data: zusage, error: zusageError } = await supabase
    .from('zusagen')
    .select(ZUSAGE_SELECT)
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
    .select('id, names, max_guests, comes_from_other_continent, created_at, updated_at')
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
      'id, invitation_id, attending_ceremony, attending_reception, not_attending, guest_count, dietary_notes, message, language, submitted_at, updated_at',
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
  comesFromOtherContinent?: boolean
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
    .insert({
      names,
      max_guests: maxGuests,
      comes_from_other_continent: Boolean(input.comesFromOtherContinent),
    })
    .select('id, names, max_guests, comes_from_other_continent, created_at, updated_at')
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
      'id, invitation_id, attending_ceremony, attending_reception, not_attending, guest_count, dietary_notes, message, language, submitted_at, updated_at',
    )
    .single()

  if (zusageError || !zusage) {
    await supabase.from('invitations').delete().eq('id', invitation.id)
    return { ok: false, error: zusageError?.message || 'zusage_create_failed' }
  }

  return { ok: true, invitation: { ...invitation, zusage } }
}

export async function updateInvitation(input: {
  id: string
  names: string[]
  maxGuests: number
  comesFromOtherContinent?: boolean
}): Promise<{ ok: true; invitation: Invitation } | { ok: false; error: string }> {
  if (!isInvitationId(input.id)) return { ok: false, error: 'missing_id' }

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
    .update({
      names,
      max_guests: maxGuests,
      comes_from_other_continent: Boolean(input.comesFromOtherContinent),
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id)
    .select('id, names, max_guests, comes_from_other_continent, created_at, updated_at')
    .single()

  if (error || !invitation) {
    return { ok: false, error: error?.message || 'update_failed' }
  }

  return { ok: true, invitation }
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
  notAttending?: boolean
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

  const notAttending = Boolean(input.notAttending)
  const guestCountRaw = Math.floor(Number(input.guestCount) || 1)
  const guestCount = notAttending ? 1 : guestCountRaw

  if (!notAttending) {
    if (!Number.isFinite(guestCount) || guestCount < 1) {
      return { ok: false, error: 'guest_count_invalid', status: 400 }
    }
    if (guestCount > invitation.max_guests) {
      return { ok: false, error: 'guest_count_exceeds_max', status: 400 }
    }
  }

  const now = new Date().toISOString()
  const payload = {
    not_attending: notAttending,
    attending_ceremony: notAttending ? false : Boolean(input.attendingCeremony),
    attending_reception: notAttending ? false : Boolean(input.attendingReception),
    guest_count: guestCount,
    dietary_notes: notAttending
      ? null
      : String(input.dietaryNotes || '').trim() || null,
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

  const { data: zusage, error } = await query.select(ZUSAGE_SELECT).single()

  if (error || !zusage) {
    return { ok: false, error: error?.message || 'save_failed', status: 500 }
  }

  return { ok: true, zusage }
}
