import { createServerSupabase } from '@/lib/supabase-server'
import {
  EMPTY_GIFT_BANK,
  GIFT_BANK_SELECT,
  giftBankColumn,
  isGiftBankField,
  normalizeGiftBank,
  normalizeGiftBankValue,
  type GiftBankField,
  type GiftBankRegion,
} from '@/lib/gift-bank'
import {
  DEFAULT_NAV_HIDDEN,
  DEFAULT_NAV_ORDER,
  normalizeNavHidden,
  normalizeNavOrder,
  navKeys,
  site,
  type Lang,
  type NavKey,
} from '@/lib/site'

export type I18nText = {
  en: string
  de: string
  es: string
}

export type AgendaEntry = {
  id: string
  sort_order: number
  hour: string
  minute: string
  title: I18nText
  place: I18nText
  address: string | null
  note: I18nText
  until_label: I18nText
  maps_url: string | null
  hidden: boolean
}

export type AgendaStopView = {
  hour: string
  minute: string
  title?: string
  place: string
  address?: string
  note?: string
  until?: string
  mapsUrl?: string
}

export type AgendaVenueView = {
  key: string
  name: string
  address: string
  embedUrl: string
  directionsUrl: string
  time: string
  label: string
}

export const DEFAULT_WEDDING_AT = site.weddingDateIso
export const DEFAULT_WEDDING_TIMEZONE = 'America/Bogota'

export const WEDDING_TIMEZONE_OPTIONS = [
  { value: 'America/Bogota', labelKey: 'timezoneBogota' },
  { value: 'Europe/Berlin', labelKey: 'timezoneBerlin' },
  { value: 'Europe/Madrid', labelKey: 'timezoneMadrid' },
  { value: 'America/New_York', labelKey: 'timezoneNewYork' },
  { value: 'America/Mexico_City', labelKey: 'timezoneMexicoCity' },
  { value: 'America/Sao_Paulo', labelKey: 'timezoneSaoPaulo' },
  { value: 'UTC', labelKey: 'timezoneUtc' },
] as const

export type WeddingTimezone = (typeof WEDDING_TIMEZONE_OPTIONS)[number]['value']

export function normalizeWeddingTimezone(value: unknown): WeddingTimezone {
  const raw = String(value || '').trim()
  const match = WEDDING_TIMEZONE_OPTIONS.find((option) => option.value === raw)
  return match?.value ?? DEFAULT_WEDDING_TIMEZONE
}

const emptyI18n = (): I18nText => ({ en: '', de: '', es: '' })

function asI18n(value: unknown): I18nText {
  if (!value || typeof value !== 'object') return emptyI18n()
  const record = value as Record<string, unknown>
  return {
    en: String(record.en ?? ''),
    de: String(record.de ?? ''),
    es: String(record.es ?? ''),
  }
}

function pickI18n(value: I18nText, lang: Lang) {
  return value[lang] || value.en || value.de || value.es || ''
}

function padTimePart(value: string) {
  const n = Number(value)
  if (!Number.isFinite(n)) return String(value).padStart(2, '0').slice(0, 2)
  return String(Math.max(0, Math.min(59, Math.floor(n)))).padStart(2, '0')
}

export function normalizeI18nForm(prefix: string, form: FormData): I18nText {
  return {
    en: String(form.get(`${prefix}_en`) || '').trim(),
    de: String(form.get(`${prefix}_de`) || '').trim(),
    es: String(form.get(`${prefix}_es`) || '').trim(),
  }
}

const WEDDING_MONTHS: Record<Lang, string[]> = {
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  de: [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ],
  es: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
}

/** Calendar day in the wedding timezone, e.g. "26. Dezember 2026". */
export function formatWeddingDay(
  weddingAtIso: string,
  lang: Lang,
  timeZone: string = DEFAULT_WEDDING_TIMEZONE,
) {
  const { year, month, day } = timezoneParts(weddingAtIso, timeZone)
  const monthName = WEDDING_MONTHS[lang][Math.max(0, month - 1)] || WEDDING_MONTHS.en[0]
  if (lang === 'de') return `${day}. ${monthName} ${year}`
  if (lang === 'es') return `${day} de ${monthName} de ${year}`
  return `${day} ${monthName} ${year}`
}

export function formatWeddingDayEyebrow(
  weddingAtIso: string,
  lang: Lang,
  timeZone: string = DEFAULT_WEDDING_TIMEZONE,
) {
  const zone = normalizeWeddingTimezone(timeZone)
  const formatted = formatWeddingDay(weddingAtIso, lang, zone)
  const city =
    zone === 'America/Bogota'
      ? 'Barranquilla'
      : zone === 'Europe/Berlin'
        ? 'Berlin'
        : zone === 'Europe/Madrid'
          ? 'Madrid'
          : zone === 'America/New_York'
            ? 'New York'
            : zone === 'America/Mexico_City'
              ? 'Mexico City'
              : zone === 'America/Sao_Paulo'
                ? 'São Paulo'
                : 'UTC'
  const suffix =
    lang === 'de' ? `${city}-Zeit` : lang === 'es' ? `hora de ${city}` : `${city} time`
  return `${formatted} · ${suffix}`
}

/** Landing hero date line from admin wedding day. */
export function formatWeddingHeroDate(
  weddingAtIso: string,
  lang: Lang,
  timeZone: string = DEFAULT_WEDDING_TIMEZONE,
) {
  const zone = normalizeWeddingTimezone(timeZone)
  const city =
    zone === 'America/Bogota'
      ? 'Barranquilla'
      : zone === 'Europe/Berlin'
        ? 'Berlin'
        : zone === 'Europe/Madrid'
          ? 'Madrid'
          : zone === 'America/New_York'
            ? 'New York'
            : zone === 'America/Mexico_City'
              ? 'Mexico City'
              : zone === 'America/Sao_Paulo'
                ? 'São Paulo'
                : 'UTC'
  return `${formatWeddingDay(weddingAtIso, lang, zone)} · ${city}`
}

function timezoneParts(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: normalizeWeddingTimezone(timeZone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso))
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value || '00'
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')),
    minute: Number(get('minute')),
    second: Number(get('second')),
  }
}

export function weddingAtToDatetimeLocal(
  iso: string,
  timeZone: string = DEFAULT_WEDDING_TIMEZONE,
) {
  const parts = timezoneParts(iso, timeZone)
  const y = String(parts.year).padStart(4, '0')
  const m = String(parts.month).padStart(2, '0')
  const d = String(parts.day).padStart(2, '0')
  const hh = String(parts.hour).padStart(2, '0')
  const mm = String(parts.minute).padStart(2, '0')
  return `${y}-${m}-${d}T${hh}:${mm}`
}

export function datetimeLocalToWeddingAt(
  value: string,
  timeZone: string = DEFAULT_WEDDING_TIMEZONE,
) {
  const raw = String(value || '').trim()
  if (!raw) return DEFAULT_WEDDING_AT
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/)
  if (!match) return DEFAULT_WEDDING_AT

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = Number(match[6] || '0')
  const zone = normalizeWeddingTimezone(timeZone)

  // Find the UTC instant that shows as this wall time in `zone`.
  let guess = Date.UTC(year, month - 1, day, hour, minute, second)
  for (let i = 0; i < 3; i += 1) {
    const asZone = timezoneParts(new Date(guess).toISOString(), zone)
    const asUtc = Date.UTC(
      asZone.year,
      asZone.month - 1,
      asZone.day,
      asZone.hour,
      asZone.minute,
      asZone.second,
    )
    const desired = Date.UTC(year, month - 1, day, hour, minute, second)
    guess += desired - asUtc
  }

  const parsed = new Date(guess)
  if (Number.isNaN(parsed.getTime())) return DEFAULT_WEDDING_AT
  return parsed.toISOString()
}

const FALLBACK_AGENDA: Omit<AgendaEntry, 'id'>[] = [
  {
    sort_order: 10,
    hour: '18',
    minute: '00',
    title: { en: 'Proposal', de: 'Antrag', es: 'Propuesta' },
    place: {
      en: site.maps.ceremony.name,
      de: site.maps.ceremony.name,
      es: site.maps.ceremony.name,
    },
    address: site.maps.ceremony.address,
    note: {
      en: 'Please arrive a little early so we can begin together at 6:00 PM.',
      de: 'Bitte kommt etwas früher, damit wir um 18:00 Uhr gemeinsam beginnen können.',
      es: 'Lleguen un poco antes para empezar juntos a las 18:00.',
    },
    until_label: emptyI18n(),
    maps_url: site.maps.ceremony.directionsUrl,
    hidden: false,
  },
  {
    sort_order: 20,
    hour: '20',
    minute: '00',
    title: { en: 'Celebration', de: 'Feier', es: 'Fiesta' },
    place: {
      en: site.maps.reception.name,
      de: site.maps.reception.name,
      es: site.maps.reception.name,
    },
    address: site.maps.reception.address,
    note: {
      en: 'Dinner, dancing, and celebrating together after the ceremony.',
      de: 'Essen, Tanzen und Feiern nach dem Antrag in der Kirche.',
      es: 'Cena, baile y celebración después de la propuesta en la iglesia.',
    },
    until_label: {
      en: 'Until 02:00',
      de: 'Bis 02:00',
      es: 'Hasta las 02:00',
    },
    maps_url: site.maps.reception.directionsUrl,
    hidden: false,
  },
  {
    sort_order: 30,
    hour: '02',
    minute: '00',
    title: emptyI18n(),
    place: {
      en: 'Venue closes, thank you for celebrating with us',
      de: 'Ende der Feier, danke, dass ihr mit uns gefeiert habt',
      es: 'Cierre del salón, gracias por celebrar con nosotros',
    },
    address: null,
    note: emptyI18n(),
    until_label: emptyI18n(),
    maps_url: null,
    hidden: false,
  },
]

function mapRow(row: Record<string, unknown>): AgendaEntry {
  return {
    id: String(row.id),
    sort_order: Number(row.sort_order) || 0,
    hour: padTimePart(String(row.hour ?? '00')),
    minute: padTimePart(String(row.minute ?? '00')),
    title: asI18n(row.title),
    place: asI18n(row.place),
    address: row.address == null || row.address === '' ? null : String(row.address),
    note: asI18n(row.note),
    until_label: asI18n(row.until_label),
    maps_url: row.maps_url == null || row.maps_url === '' ? null : String(row.maps_url),
    hidden: Boolean(row.hidden),
  }
}

export type NavSettings = {
  order: NavKey[]
  hidden: NavKey[]
}

export async function getNavSettings(): Promise<NavSettings> {
  const sb = createServerSupabase()
  if (!sb) return { order: DEFAULT_NAV_ORDER, hidden: DEFAULT_NAV_HIDDEN }
  const { data, error } = await sb
    .from('site_settings')
    .select('nav_order, nav_hidden')
    .eq('id', 1)
    .maybeSingle()
  if (error || !data) return { order: DEFAULT_NAV_ORDER, hidden: DEFAULT_NAV_HIDDEN }
  return {
    order: normalizeNavOrder(data.nav_order),
    hidden: normalizeNavHidden(data.nav_hidden),
  }
}

export async function getNavOrder(): Promise<NavKey[]> {
  const settings = await getNavSettings()
  return settings.order
}

export async function getNavHidden(): Promise<NavKey[]> {
  const settings = await getNavSettings()
  return settings.hidden
}

export async function updateNavOrder(order: NavKey[]) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  const normalized = normalizeNavOrder(order)
  if (normalized.length !== navKeys.length) {
    return { ok: false as const, error: 'invalid_nav_order' }
  }
  const { error } = await sb
    .from('site_settings')
    .update({ nav_order: normalized, updated_at: new Date().toISOString() })
    .eq('id', 1)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function updateNavHidden(hidden: NavKey[]) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  const normalized = normalizeNavHidden(hidden)
  const { error } = await sb
    .from('site_settings')
    .update({ nav_hidden: normalized, updated_at: new Date().toISOString() })
    .eq('id', 1)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function setNavKeyHidden(key: NavKey, hidden: boolean) {
  if (!navKeys.includes(key)) return { ok: false as const, error: 'invalid_nav_key' }
  const current = await getNavHidden()
  const next = hidden
    ? normalizeNavHidden([...current, key])
    : current.filter((item) => item !== key)
  return updateNavHidden(next)
}

export async function getWeddingAtIso() {
  const settings = await getWeddingSettings()
  return settings.weddingAt
}

export async function getWeddingTimezone() {
  const settings = await getWeddingSettings()
  return settings.timeZone
}

export async function getWeddingSettings() {
  const sb = createServerSupabase()
  if (!sb) {
    return {
      weddingAt: DEFAULT_WEDDING_AT,
      timeZone: DEFAULT_WEDDING_TIMEZONE as WeddingTimezone,
    }
  }
  const { data, error } = await sb
    .from('site_settings')
    .select('wedding_at, wedding_timezone')
    .eq('id', 1)
    .maybeSingle()
  if (error || !data?.wedding_at) {
    return {
      weddingAt: DEFAULT_WEDDING_AT,
      timeZone: DEFAULT_WEDDING_TIMEZONE as WeddingTimezone,
    }
  }
  const parsed = new Date(data.wedding_at)
  return {
    weddingAt: Number.isNaN(parsed.getTime()) ? DEFAULT_WEDDING_AT : parsed.toISOString(),
    timeZone: normalizeWeddingTimezone(
      'wedding_timezone' in data ? (data as { wedding_timezone?: string }).wedding_timezone : undefined,
    ),
  }
}

export async function updateWeddingAt(iso: string, timeZone?: string) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  const payload: Record<string, string> = {
    wedding_at: iso,
    updated_at: new Date().toISOString(),
  }
  if (timeZone) payload.wedding_timezone = normalizeWeddingTimezone(timeZone)
  const { error } = await sb.from('site_settings').upsert({ id: 1, ...payload })
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function getGiftIban(): Promise<string | null> {
  const bank = await getGiftBank()
  return bank.iban
}

export async function getGiftBank() {
  const sb = createServerSupabase()
  if (!sb) return { ...EMPTY_GIFT_BANK }
  const { data, error } = await sb
    .from('site_settings')
    .select(GIFT_BANK_SELECT)
    .eq('id', 1)
    .maybeSingle()
  if (error || !data) return { ...EMPTY_GIFT_BANK }
  return normalizeGiftBank(data)
}

export async function updateGiftBankField(
  region: GiftBankRegion,
  field: GiftBankField,
  value: string | null,
) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  if (!isGiftBankField(region, field)) {
    return { ok: false as const, error: 'invalid field' }
  }
  const column = giftBankColumn(region, field)
  const next = normalizeGiftBankValue(region, field, value)
  const { error } = await sb
    .from('site_settings')
    .update({ [column]: next, updated_at: new Date().toISOString() })
    .eq('id', 1)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function updateGiftIban(iban: string | null) {
  return updateGiftBankField('de', 'iban', iban)
}

export async function listAgendaEntries(options?: { fallback?: boolean }) {
  const useFallback = options?.fallback !== false
  const sb = createServerSupabase()
  if (!sb) {
    if (!useFallback) return []
    return FALLBACK_AGENDA.map((entry, index) => ({
      ...entry,
      id: `fallback-${index}`,
    }))
  }
  const { data, error } = await sb
    .from('agenda_entries')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) {
    if (!useFallback) return []
    return FALLBACK_AGENDA.map((entry, index) => ({
      ...entry,
      id: `fallback-${index}`,
    }))
  }
  if (!data?.length) {
    if (!useFallback) return []
    return FALLBACK_AGENDA.map((entry, index) => ({
      ...entry,
      id: `fallback-${index}`,
    }))
  }
  return data.map((row) => mapRow(row as Record<string, unknown>))
}

export function agendaToStops(entries: AgendaEntry[], lang: Lang): AgendaStopView[] {
  return entries.map((entry) => {
    const title = pickI18n(entry.title, lang)
    const place = pickI18n(entry.place, lang)
    const note = pickI18n(entry.note, lang)
    const until = pickI18n(entry.until_label, lang)
    return {
      hour: entry.hour,
      minute: entry.minute,
      title: title || undefined,
      place: place || title || '—',
      address: entry.address || undefined,
      note: note || undefined,
      until: until || undefined,
      mapsUrl: entry.maps_url || undefined,
    }
  })
}

export function agendaToVenues(entries: AgendaEntry[], lang: Lang): AgendaVenueView[] {
  return entries
    .filter((entry) => entry.maps_url && entry.address)
    .map((entry, index) => {
      const name = pickI18n(entry.place, lang) || pickI18n(entry.title, lang)
      const address = entry.address || ''
      const label = pickI18n(entry.title, lang) || name
      const mapQuery = name ? `${name}, ${address}` : address
      const directionsUrl =
        entry.maps_url ||
        `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`
      return {
        key: entry.id || `venue-${index}`,
        name,
        address,
        embedUrl: `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`,
        directionsUrl,
        time: `${entry.hour}:${entry.minute}`,
        label,
      }
    })
}

export async function createAgendaEntry(input?: Partial<AgendaEntry>) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  const existing = await listAgendaEntries()
  const nextOrder =
    existing.reduce((max, entry) => Math.max(max, entry.sort_order), 0) + 10
  const payload = {
    sort_order: input?.sort_order ?? nextOrder,
    hour: padTimePart(input?.hour ?? '12'),
    minute: padTimePart(input?.minute ?? '00'),
    title: input?.title ?? emptyI18n(),
    place: input?.place ?? emptyI18n(),
    address: input?.address ?? null,
    note: input?.note ?? emptyI18n(),
    until_label: input?.until_label ?? emptyI18n(),
    maps_url: input?.maps_url ?? null,
    hidden: input?.hidden ?? false,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await sb.from('agenda_entries').insert(payload).select('id').single()
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const, id: data.id as string }
}

export async function updateAgendaEntry(id: string, input: Partial<AgendaEntry>) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  if (id.startsWith('fallback-')) {
    return { ok: false as const, error: 'Run the site_times_and_data migration first.' }
  }
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (input.sort_order != null) payload.sort_order = Number(input.sort_order) || 0
  if (input.hour != null) payload.hour = padTimePart(input.hour)
  if (input.minute != null) payload.minute = padTimePart(input.minute)
  if (input.title) payload.title = input.title
  if (input.place) payload.place = input.place
  if (input.address !== undefined) payload.address = input.address || null
  if (input.note) payload.note = input.note
  if (input.until_label) payload.until_label = input.until_label
  if (input.maps_url !== undefined) payload.maps_url = input.maps_url || null
  if (input.hidden !== undefined) payload.hidden = Boolean(input.hidden)
  const { error } = await sb.from('agenda_entries').update(payload).eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function deleteAgendaEntry(id: string) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  if (id.startsWith('fallback-')) {
    return { ok: false as const, error: 'Run the site_times_and_data migration first.' }
  }
  const { error } = await sb.from('agenda_entries').delete().eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export type FaqEntry = {
  id: string
  sort_order: number
  question: I18nText
  answer: I18nText
  published: boolean
}

export type FaqPublicItem = {
  id: string
  q: string
  a: string
}

function mapFaqRow(row: Record<string, unknown>): FaqEntry {
  return {
    id: String(row.id),
    sort_order: Number(row.sort_order) || 0,
    question: asI18n(row.question),
    answer: asI18n(row.answer),
    published: row.published !== false,
  }
}

export async function listFaqEntries(options?: { publishedOnly?: boolean }) {
  const publishedOnly = options?.publishedOnly !== false
  const sb = createServerSupabase()
  if (!sb) return []
  let query = sb
    .from('faq_entries')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (publishedOnly) query = query.eq('published', true)
  const { data, error } = await query
  if (error || !data) return []
  return data.map((row) => mapFaqRow(row as Record<string, unknown>))
}

export function faqToPublicItems(entries: FaqEntry[], lang: Lang): FaqPublicItem[] {
  return entries
    .filter((entry) => entry.published)
    .map((entry) => ({
      id: entry.id,
      q: pickI18n(entry.question, lang),
      a: pickI18n(entry.answer, lang),
    }))
    .filter((item) => item.q.trim() && item.a.trim())
}

export async function createFaqEntry(input?: Partial<FaqEntry>) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  const existing = await listFaqEntries({ publishedOnly: false })
  const nextOrder =
    existing.reduce((max, entry) => Math.max(max, entry.sort_order), 0) + 10
  const payload = {
    sort_order: input?.sort_order ?? nextOrder,
    question: input?.question ?? { en: 'New question', de: 'Neue Frage', es: 'Nueva pregunta' },
    answer: input?.answer ?? emptyI18n(),
    published: input?.published ?? true,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await sb.from('faq_entries').insert(payload).select('id').single()
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const, id: data.id as string }
}

export async function updateFaqEntry(id: string, input: Partial<FaqEntry>) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (input.sort_order != null) payload.sort_order = Number(input.sort_order) || 0
  if (input.question) payload.question = input.question
  if (input.answer) payload.answer = input.answer
  if (input.published != null) payload.published = Boolean(input.published)
  const { error } = await sb.from('faq_entries').update(payload).eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function deleteFaqEntry(id: string) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  const { error } = await sb.from('faq_entries').delete().eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function moveFaqEntry(id: string, direction: 'up' | 'down') {
  const entries = await listFaqEntries({ publishedOnly: false })
  const index = entries.findIndex((entry) => entry.id === id)
  if (index < 0) return { ok: false as const, error: 'not_found' }
  const swapWith = direction === 'up' ? index - 1 : index + 1
  if (swapWith < 0 || swapWith >= entries.length) return { ok: true as const }
  const current = entries[index]
  const other = entries[swapWith]
  const a = await updateFaqEntry(current.id, { sort_order: other.sort_order })
  if (!a.ok) return a
  const b = await updateFaqEntry(other.id, { sort_order: current.sort_order })
  return b
}
