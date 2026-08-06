import { createServerSupabase } from '@/lib/supabase-server'
import { site, type Lang } from '@/lib/site'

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

function weddingLocale(lang: Lang) {
  return lang === 'de' ? 'de-DE' : lang === 'es' ? 'es-CO' : 'en-GB'
}

/** Calendar day in Barranquilla time, e.g. "26. Dezember 2026". */
export function formatWeddingDay(weddingAtIso: string, lang: Lang) {
  return new Intl.DateTimeFormat(weddingLocale(lang), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Bogota',
  }).format(new Date(weddingAtIso))
}

export function formatWeddingDayEyebrow(weddingAtIso: string, lang: Lang) {
  const formatted = formatWeddingDay(weddingAtIso, lang)
  const suffix =
    lang === 'de' ? 'Barranquilla-Zeit' : lang === 'es' ? 'hora de Barranquilla' : 'Barranquilla time'
  return `${formatted} · ${suffix}`
}

/** Landing hero date line from admin wedding day. */
export function formatWeddingHeroDate(weddingAtIso: string, lang: Lang) {
  return `${formatWeddingDay(weddingAtIso, lang)} · Barranquilla`
}

export function weddingAtToDatetimeLocal(iso: string) {
  const date = new Date(iso)
  // Edit in Barranquilla local time (UTC-5, no DST)
  const shifted = new Date(date.getTime() - 5 * 60 * 60 * 1000)
  return shifted.toISOString().slice(0, 16)
}

export function datetimeLocalToWeddingAt(value: string) {
  const raw = String(value || '').trim()
  if (!raw) return DEFAULT_WEDDING_AT
  // Treat admin input as America/Bogota wall time.
  const withOffset = raw.length === 16 ? `${raw}:00-05:00` : raw
  const parsed = new Date(withOffset)
  if (Number.isNaN(parsed.getTime())) return DEFAULT_WEDDING_AT
  return parsed.toISOString()
}

const FALLBACK_AGENDA: Omit<AgendaEntry, 'id'>[] = [
  {
    sort_order: 10,
    hour: '19',
    minute: '00',
    title: { en: 'Proposal', de: 'Antrag', es: 'Propuesta' },
    place: {
      en: site.maps.ceremony.name,
      de: site.maps.ceremony.name,
      es: site.maps.ceremony.name,
    },
    address: site.maps.ceremony.address,
    note: {
      en: 'Please arrive a little early so we can begin together at 7:00 PM.',
      de: 'Bitte kommt etwas früher, damit wir um 19:00 Uhr gemeinsam beginnen können.',
      es: 'Lleguen un poco antes para empezar juntos a las 19:00.',
    },
    until_label: emptyI18n(),
    maps_url: site.maps.ceremony.directionsUrl,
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
  },
  {
    sort_order: 30,
    hour: '02',
    minute: '00',
    title: emptyI18n(),
    place: {
      en: 'Venue closes — thank you for celebrating with us',
      de: 'Ende der Feier — danke, dass ihr mit uns gefeiert habt',
      es: 'Cierre del salón — gracias por celebrar con nosotros',
    },
    address: null,
    note: emptyI18n(),
    until_label: emptyI18n(),
    maps_url: null,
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
  }
}

export async function getWeddingAtIso() {
  const sb = createServerSupabase()
  if (!sb) return DEFAULT_WEDDING_AT
  const { data, error } = await sb.from('site_settings').select('wedding_at').eq('id', 1).maybeSingle()
  if (error || !data?.wedding_at) return DEFAULT_WEDDING_AT
  const parsed = new Date(data.wedding_at)
  if (Number.isNaN(parsed.getTime())) return DEFAULT_WEDDING_AT
  return parsed.toISOString()
}

export async function updateWeddingAt(iso: string) {
  const sb = createServerSupabase()
  if (!sb) return { ok: false as const, error: 'supabase_missing' }
  const { error } = await sb
    .from('site_settings')
    .upsert({ id: 1, wedding_at: iso, updated_at: new Date().toISOString() })
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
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
      return {
        key: entry.id || `venue-${index}`,
        name,
        address,
        embedUrl: `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`,
        directionsUrl: entry.maps_url || `https://www.google.com/maps?q=${encodeURIComponent(address)}`,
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
