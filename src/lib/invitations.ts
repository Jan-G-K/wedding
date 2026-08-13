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

const INVITATION_SELECT =
  'id, names, max_guests, comes_from_other_continent, link_sent, created_at, updated_at'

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
  localCount: number
  pendingCount: number
  confirmedCount: number
  declinedCount: number
  respondedCount: number
  confirmedGuestCount: number
  declinedGuestEstimate: number
  pendingSeatEstimate: number
  responseRatePercent: number
  confirmationRatePercent: number
  capacityUsedPercent: number
  capacityOpenGuests: number
  ceremonyOnlyGuests: number
  partyOnlyGuests: number
  bothGuests: number
  ceremonyGuests: number
  partyGuests: number
  recentResponsesCount: number
  avgMaxGuestsPerInvitation: number
  avgConfirmedGuests: number
  responseDonut: DonutSegment[]
  attendanceDonut: DonutSegment[]
  originDonut: DonutSegment[]
  capacitySegments: CapacitySegment[]
  weeklyResponses: WeeklyResponseBucket[]
}

export type DonutSegment = {
  id: string
  value: number
  percent: number
  color: string
  d: string
}

export type CapacitySegment = {
  id: string
  value: number
  percent: number
  color: string
}

export type WeeklyResponseBucket = {
  key: string
  label: string
  confirmed: number
  declined: number
  total: number
}

const DEFAULT_VENUE_MAX_GUESTS = 50
const DEFAULT_RESERVED_SEATS = 2

const CHART = {
  confirmed: '#8fd997',
  declined: '#f2b8b5',
  pending: '#a8c7fa',
  ceremony: '#c5b3f0',
  party: '#f9deac',
  both: '#8fd997',
  colombia: '#a8c7fa',
  abroad: '#f9deac',
  reserved: '#938f99',
  filled: '#8fd997',
  open: '#43474e',
} as const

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

function roundPercent(part: number, total: number) {
  if (!total) return 0
  return Math.round((part / total) * 100)
}

function polar(cx: number, cy: number, r: number, angle: number) {
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  }
}

function donutSegmentPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startAngle: number,
  endAngle: number,
) {
  const sweep = endAngle - startAngle
  if (sweep <= 0) return ''
  // Full circle needs two arcs (SVG can't draw a full circle as one arc).
  if (sweep >= Math.PI * 2 - 1e-6) {
    const mid = startAngle + Math.PI
    const o0 = polar(cx, cy, rOuter, startAngle)
    const o1 = polar(cx, cy, rOuter, mid)
    const o2 = polar(cx, cy, rOuter, startAngle + Math.PI * 2)
    const i0 = polar(cx, cy, rInner, startAngle)
    const i1 = polar(cx, cy, rInner, mid)
    const i2 = polar(cx, cy, rInner, startAngle + Math.PI * 2)
    return [
      `M ${o0.x} ${o0.y}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${o1.x} ${o1.y}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${o2.x} ${o2.y}`,
      `L ${i2.x} ${i2.y}`,
      `A ${rInner} ${rInner} 0 1 0 ${i1.x} ${i1.y}`,
      `A ${rInner} ${rInner} 0 1 0 ${i0.x} ${i0.y}`,
      'Z',
    ].join(' ')
  }
  const large = sweep > Math.PI ? 1 : 0
  const o0 = polar(cx, cy, rOuter, startAngle)
  const o1 = polar(cx, cy, rOuter, endAngle)
  const i1 = polar(cx, cy, rInner, endAngle)
  const i0 = polar(cx, cy, rInner, startAngle)
  return [
    `M ${o0.x} ${o0.y}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${o1.x} ${o1.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${i0.x} ${i0.y}`,
    'Z',
  ].join(' ')
}

export function buildDonutSegments(
  items: { id: string; value: number; color: string }[],
  opts?: { size?: number; thickness?: number },
): DonutSegment[] {
  const size = opts?.size ?? 168
  const thickness = opts?.thickness ?? 26
  const cx = size / 2
  const cy = size / 2
  const rOuter = size / 2 - 3
  const rInner = Math.max(8, rOuter - thickness)
  const total = items.reduce((sum, item) => sum + Math.max(0, item.value), 0)
  if (!total) {
    return [
      {
        id: 'empty',
        value: 0,
        percent: 0,
        color: CHART.open,
        d: donutSegmentPath(cx, cy, rOuter, rInner, -Math.PI / 2, Math.PI * 1.5),
      },
    ]
  }

  let angle = -Math.PI / 2
  const gap = items.filter((item) => item.value > 0).length > 1 ? 0.045 : 0
  return items
    .filter((item) => item.value > 0)
    .map((item) => {
      const sweep = Math.max(0, (item.value / total) * Math.PI * 2 - gap)
      const start = angle + gap / 2
      const end = start + sweep
      angle += (item.value / total) * Math.PI * 2
      return {
        id: item.id,
        value: item.value,
        percent: roundPercent(item.value, total),
        color: item.color,
        d: donutSegmentPath(cx, cy, rOuter, rInner, start, end),
      }
    })
}

function startOfWeek(date: Date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = (d.getDay() + 6) % 7 // Monday = 0
  d.setDate(d.getDate() - day)
  return d
}

function weekKey(date: Date) {
  return startOfWeek(date).toISOString().slice(0, 10)
}

const LOCALE_BY_LANG: Record<Lang, string> = {
  de: 'de-DE',
  en: 'en-GB',
  es: 'es-CO',
}

function formatWeekLabel(isoDate: string, locale: string) {
  const d = new Date(`${isoDate}T12:00:00`)
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
}

export function computeInvitationStats(
  invitations: InvitationWithZusage[],
  options?: { venueMaxGuests?: number; reservedSeats?: number; lang?: Lang },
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
  let totalMaxGuests = 0
  let colombiaMaxGuests = 0
  let otherContinentMaxGuests = 0
  let totalNamedGuests = 0
  let colombiaNamedGuests = 0
  let otherContinentNamedGuests = 0
  let farAwayCount = 0
  let localCount = 0
  let pendingCount = 0
  let confirmedCount = 0
  let declinedCount = 0
  let confirmedGuestCount = 0
  let declinedGuestEstimate = 0
  let ceremonyOnlyGuests = 0
  let partyOnlyGuests = 0
  let bothGuests = 0
  let recentResponsesCount = 0

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const weekBuckets = new Map<string, { confirmed: number; declined: number }>()
  const now = new Date()
  const currentWeek = startOfWeek(now)
  for (let i = 7; i >= 0; i--) {
    const week = new Date(currentWeek)
    week.setDate(currentWeek.getDate() - i * 7)
    weekBuckets.set(weekKey(week), { confirmed: 0, declined: 0 })
  }

  for (const item of invitations) {
    const maxGuests = item.max_guests
    const named = item.names.length
    totalMaxGuests += maxGuests
    totalNamedGuests += named

    if (item.comes_from_other_continent) {
      farAwayCount += 1
      otherContinentMaxGuests += maxGuests
      otherContinentNamedGuests += named
    } else {
      localCount += 1
      colombiaMaxGuests += maxGuests
      colombiaNamedGuests += named
    }

    const zusage = item.zusage
    if (isZusagePending(zusage)) {
      pendingCount += 1
      continue
    }

    const submittedAt = zusage?.submitted_at
    if (submittedAt) {
      const submittedMs = new Date(submittedAt).getTime()
      if (submittedMs >= sevenDaysAgo) recentResponsesCount += 1
      const key = weekKey(new Date(submittedAt))
      const bucket = weekBuckets.get(key)
      if (bucket) {
        if (isZusageConfirmed(zusage)) bucket.confirmed += 1
        else if (isZusageDeclined(zusage)) bucket.declined += 1
      }
    }

    if (isZusageDeclined(zusage)) {
      declinedCount += 1
      declinedGuestEstimate += named || 1
      continue
    }

    if (isZusageConfirmed(zusage)) {
      confirmedCount += 1
      const guests = zusage?.guest_count ?? 0
      confirmedGuestCount += guests
      const ceremony = Boolean(zusage?.attending_ceremony)
      const reception = Boolean(zusage?.attending_reception)
      if (ceremony && !reception) ceremonyOnlyGuests += guests
      else if (!ceremony && reception) partyOnlyGuests += guests
      else if (ceremony && reception) bothGuests += guests
    }
  }

  const respondedCount = confirmedCount + declinedCount
  const responseRatePercent = roundPercent(respondedCount, invitationCount)
  const confirmationRatePercent = roundPercent(confirmedCount, invitationCount)
  const capacityUsedPercent = guestCapacity
    ? roundPercent(confirmedGuestCount, guestCapacity)
    : confirmedGuestCount > 0
      ? 100
      : 0
  const capacityOpenGuests = Math.max(0, guestCapacity - confirmedGuestCount)
  const pendingSeatEstimate = Math.max(
    0,
    totalMaxGuests - confirmedGuestCount - declinedGuestEstimate,
  )
  const ceremonyGuests = ceremonyOnlyGuests + bothGuests
  const partyGuests = partyOnlyGuests + bothGuests

  const responseDonut = buildDonutSegments([
    { id: 'confirmed', value: confirmedCount, color: CHART.confirmed },
    { id: 'declined', value: declinedCount, color: CHART.declined },
    { id: 'pending', value: pendingCount, color: CHART.pending },
  ])
  const attendanceDonut = buildDonutSegments([
    { id: 'both', value: bothGuests, color: CHART.both },
    { id: 'ceremony', value: ceremonyOnlyGuests, color: CHART.ceremony },
    { id: 'party', value: partyOnlyGuests, color: CHART.party },
  ])
  const originDonut = buildDonutSegments([
    { id: 'colombia', value: localCount, color: CHART.colombia },
    { id: 'abroad', value: farAwayCount, color: CHART.abroad },
  ])

  const capacityTotal = Math.max(venueMaxGuests, 1)
  const capacitySegments: CapacitySegment[] = [
    {
      id: 'reserved',
      value: reservedSeats,
      percent: roundPercent(reservedSeats, capacityTotal),
      color: CHART.reserved,
    },
    {
      id: 'filled',
      value: confirmedGuestCount,
      percent: roundPercent(confirmedGuestCount, capacityTotal),
      color: CHART.filled,
    },
    {
      id: 'open',
      value: capacityOpenGuests,
      percent: roundPercent(capacityOpenGuests, capacityTotal),
      color: CHART.open,
    },
  ]

  const weekLocale = LOCALE_BY_LANG[options?.lang ?? 'es'] ?? 'es-CO'
  const weeklyResponses: WeeklyResponseBucket[] = [...weekBuckets.entries()].map(
    ([key, value]) => ({
      key,
      label: formatWeekLabel(key, weekLocale),
      confirmed: value.confirmed,
      declined: value.declined,
      total: value.confirmed + value.declined,
    }),
  )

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
    localCount,
    pendingCount,
    confirmedCount,
    declinedCount,
    respondedCount,
    confirmedGuestCount,
    declinedGuestEstimate,
    pendingSeatEstimate,
    responseRatePercent,
    confirmationRatePercent,
    capacityUsedPercent,
    capacityOpenGuests,
    ceremonyOnlyGuests,
    partyOnlyGuests,
    bothGuests,
    ceremonyGuests,
    partyGuests,
    recentResponsesCount,
    avgMaxGuestsPerInvitation: invitationCount ? totalMaxGuests / invitationCount : 0,
    avgConfirmedGuests: confirmedCount ? confirmedGuestCount / confirmedCount : 0,
    responseDonut,
    attendanceDonut,
    originDonut,
    capacitySegments,
    weeklyResponses,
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

/** Legacy floral invitation — kept for manual access, not linked from admin. */
export function invitation2PublicPath(lang: Lang, id: string) {
  return pathFor(lang, `invitation2/${id}`)
}

export function invitation2PublicUrl(lang: Lang, id: string, origin?: string) {
  return absoluteUrl(invitation2PublicPath(lang, id), origin)
}

export function invitationPdfPublicPath(lang: Lang, id: string) {
  return pathFor(lang, `invitation/${id}/pdf`)
}

export function invitationPdfPublicUrl(lang: Lang, id: string, origin?: string) {
  return absoluteUrl(invitationPdfPublicPath(lang, id), origin)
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
    .select(INVITATION_SELECT)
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
    .select(INVITATION_SELECT)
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
      link_sent: false,
    })
    .select(INVITATION_SELECT)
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
    .select(INVITATION_SELECT)
    .single()

  if (error || !invitation) {
    return { ok: false, error: error?.message || 'update_failed' }
  }

  return { ok: true, invitation }
}

export async function setInvitationLinkSent(input: {
  id: string
  linkSent: boolean
}): Promise<{ ok: true; invitation: Invitation } | { ok: false; error: string }> {
  if (!isInvitationId(input.id)) return { ok: false, error: 'missing_id' }

  const supabase = createServerSupabase()
  if (!supabase) return { ok: false, error: 'unavailable' }

  const { data: invitation, error } = await supabase
    .from('invitations')
    .update({
      link_sent: Boolean(input.linkSent),
      updated_at: new Date().toISOString(),
    })
    .eq('id', input.id)
    .select(INVITATION_SELECT)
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
