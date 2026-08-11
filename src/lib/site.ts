export const languages = ['en', 'de', 'es'] as const
export type Lang = (typeof languages)[number]

const ceremonyAddress =
  'Cra. 44 #82-191, Nte. Centro Historico, Barranquilla, Atlántico, Colombia'
const ceremonyDirectionsDestination =
  'AND WORSHIP CHURCH OF FAITH, Cra. 44 #82-191, Nte. Centro Historico, Barranquilla, Atlántico, Colombia'
const receptionAddress =
  'Cl. 81 # 42B - 70, Nte. Centro Historico, Barranquilla, Atlántico, Colombia'

export const site = {
  partner1: 'Jan',
  partner2: 'Mafe',
  monogram: 'J & M',
  weddingDateIso: '2026-12-26T19:00:00-05:00',
  city: 'Barranquilla',
  country: 'Colombia',
  contactEmail: 'klasenjan977@gmail.com',
  contacts: [
    {
      id: 'mafe',
      name: 'Maria Fernanda Carbono Orellano',
      phone: '+491633721095',
      phoneDisplay: '+49 163 3721095',
    },
    {
      id: 'jan',
      name: 'Jan Klasen',
      phone: '+4917636375846',
      phoneDisplay: '+49 176 36375846',
      email: 'klasenjan977@gmail.com',
    },
  ] as const,
  spotifyPlaylistUrl:
    'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO',
  maps: {
    ceremony: {
      name: 'Iglesia de Fé y Adoración',
      address: ceremonyAddress,
      embedUrl: `https://www.google.com/maps?q=${encodeURIComponent(ceremonyDirectionsDestination)}&output=embed`,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ceremonyDirectionsDestination)}`,
    },
    reception: {
      name: 'Salón de Eventos Las Trinitarias',
      address: receptionAddress,
      embedUrl: `https://www.google.com/maps?q=${encodeURIComponent(receptionAddress)}&output=embed`,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(receptionAddress)}`,
    },
  },
  gifts: {
    accountName: 'Maria Fernanda Carbono Orellano',
  },
  cultures: ['German', 'Colombian'] as const,
}

export const navKeys = [
  'home',
  'story',
  'gallery',
  'location',
  'guestbook',
  'songWishes',
  'contact',
  'weddingPhotos',
] as const

export type NavKey = (typeof navKeys)[number]

export const navRoutes: Record<NavKey | 'rsvp' | 'faq', string> = {
  home: '',
  story: 'story',
  gallery: 'gallery',
  weddingPhotos: 'wedding-photos',
  location: 'location',
  guestbook: 'guestbook',
  songWishes: 'song-wishes',
  rsvp: 'rsvp',
  faq: 'faq',
  contact: 'contact',
}

export const DEFAULT_NAV_ORDER: NavKey[] = [...navKeys]
export const DEFAULT_NAV_HIDDEN: NavKey[] = []

export function normalizeNavOrder(raw: unknown): NavKey[] {
  const valid = new Set<NavKey>(navKeys)
  const fallback = DEFAULT_NAV_ORDER
  if (!Array.isArray(raw)) return fallback

  const seen = new Set<NavKey>()
  const ordered: NavKey[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const key = item as NavKey
    if (!valid.has(key) || seen.has(key)) continue
    ordered.push(key)
    seen.add(key)
  }
  for (const key of fallback) {
    if (!seen.has(key)) ordered.push(key)
  }
  return ordered
}

export function normalizeNavHidden(raw: unknown): NavKey[] {
  const valid = new Set<NavKey>(navKeys)
  if (!Array.isArray(raw)) return DEFAULT_NAV_HIDDEN
  const seen = new Set<NavKey>()
  const hidden: NavKey[] = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const key = item as NavKey
    if (!valid.has(key) || seen.has(key)) continue
    hidden.push(key)
    seen.add(key)
  }
  return hidden
}

/** Header nav tabs (order preserved, hidden keys removed). */
export function visibleNavKeys(
  order: NavKey[] = DEFAULT_NAV_ORDER,
  hidden: NavKey[] = DEFAULT_NAV_HIDDEN,
): NavKey[] {
  const hiddenSet = new Set(normalizeNavHidden(hidden))
  return normalizeNavOrder(order).filter((key) => !hiddenSet.has(key))
}

/** Pages linked in the footer prev/next bar (home + hidden excluded). */
export function flowNavKeys(
  order: NavKey[] = DEFAULT_NAV_ORDER,
  hidden: NavKey[] = DEFAULT_NAV_HIDDEN,
): NavKey[] {
  return visibleNavKeys(order, hidden).filter((key) => key !== 'home')
}

export function navKeyFromPath(pathWithoutLang: string): NavKey | null {
  const clean = pathWithoutLang.replace(/^\/+|\/+$/g, '')
  if (clean === '') return 'home'
  for (const key of navKeys) {
    if (navRoutes[key] === clean) return key
  }
  return null
}

export function getFlowNavNeighbors(
  current: NavKey,
  order: NavKey[] = DEFAULT_NAV_ORDER,
  hidden: NavKey[] = DEFAULT_NAV_HIDDEN,
): { prev?: NavKey; next?: NavKey } {
  const chain = flowNavKeys(order, hidden)
  const index = chain.indexOf(current)
  if (index !== -1) {
    return {
      prev: index > 0 ? chain[index - 1] : undefined,
      next: index < chain.length - 1 ? chain[index + 1] : undefined,
    }
  }

  // Hidden page still reachable by URL: bridge to nearest visible neighbors.
  const full = flowNavKeys(order, [])
  const fullIndex = full.indexOf(current)
  if (fullIndex === -1) return {}
  const hiddenSet = new Set(normalizeNavHidden(hidden))
  let prev: NavKey | undefined
  for (let i = fullIndex - 1; i >= 0; i--) {
    if (!hiddenSet.has(full[i])) {
      prev = full[i]
      break
    }
  }
  let next: NavKey | undefined
  for (let i = fullIndex + 1; i < full.length; i++) {
    if (!hiddenSet.has(full[i])) {
      next = full[i]
      break
    }
  }
  return { prev, next }
}

export function pathFor(lang: Lang, route = '') {
  const clean = route.replace(/^\/+|\/+$/g, '')
  return clean ? `/${lang}/${clean}` : `/${lang}/`
}

/** Default WhatsApp / social share image (1200×630 JPG). Override per route later via BaseLayout `ogImage`. */
export const defaultOgImage = '/images/og-default.jpg'

/** Shared invite link preview (WhatsApp / iMessage / Telegram). */
export const invitationOgImage = '/images/og-invitation.jpg'

/** Absolute URL for Open Graph tags (scrapers require full URLs). */
export function absoluteUrl(path: string, siteOrigin = 'https://mafe-jan.vercel.app') {
  if (/^https?:\/\//i.test(path)) return path
  const origin = siteOrigin.replace(/\/+$/, '')
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${origin}${normalized}`
}

export type SharePage =
  | 'home'
  | 'invitation'
  | 'story'
  | 'location'
  | 'rsvp'
  | 'guestbook'
  | 'songWishes'
  | 'gallery'
  | 'weddingPhotos'
  | 'faq'
  | 'contact'

/**
 * Guest wedding-photo uploads unlock on the wedding calendar day
 * in the configured wedding timezone (default: Barranquilla / America/Bogota).
 * Pass values from `getWeddingSettings()`.
 */
export function isGalleryUnlocked(weddingAtIso: string, timeZone = 'America/Bogota') {
  const zone = timeZone || 'America/Bogota'
  const dayFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const today = dayFormat.format(new Date())
  const unlockDay = dayFormat.format(new Date(weddingAtIso))
  return today >= unlockDay
}
