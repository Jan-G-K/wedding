export const languages = ['en', 'de', 'es'] as const
export type Lang = (typeof languages)[number]

const ceremonyAddress =
  'Cra. 44 #82-191, Nte. Centro Historico, Barranquilla, Atlántico, Colombia'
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
      name: 'Klasen Jan',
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
      embedUrl: `https://www.google.com/maps?q=${encodeURIComponent(ceremonyAddress)}&output=embed`,
      directionsUrl:
        'https://www.google.com/maps/place/IGLESIA+DE+F%C3%89+Y+ADORACI%C3%93N,+Cra.+44+%2382-191,+Nte.+Centro+Historico,+Barranquilla,+Atl%C3%A1ntico,+Colombia/@10.9889,-74.7889,17z',
    },
    reception: {
      name: 'Salón de Eventos Las Trinitarias',
      address: receptionAddress,
      embedUrl: `https://www.google.com/maps?q=${encodeURIComponent(receptionAddress)}&output=embed`,
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=Cl.+81+%23+42B+-+70,+Nte.+Centro+Historico,+Barranquilla,+Atl%C3%A1ntico,+Colombia',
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
  'party',
  'location',
  'guestbook',
  'songWishes',
  'contact',
] as const

export type NavKey = (typeof navKeys)[number] | 'weddingPhotos'

export const navRoutes: Record<NavKey | 'rsvp' | 'faq', string> = {
  home: '',
  story: 'story',
  gallery: 'gallery',
  weddingPhotos: 'wedding-photos',
  party: 'party',
  location: 'location',
  guestbook: 'guestbook',
  songWishes: 'song-wishes',
  rsvp: 'rsvp',
  faq: 'faq',
  contact: 'contact',
}

/** Header/mobile nav keys; wedding photos appear only after unlock day. */
export function visibleNavKeys(unlocked = isGalleryUnlocked()): NavKey[] {
  return unlocked ? [...navKeys, 'weddingPhotos'] : [...navKeys]
}

export function pathFor(lang: Lang, route = '') {
  const clean = route.replace(/^\/+|\/+$/g, '')
  return clean ? `/${lang}/${clean}` : `/${lang}/`
}

/** Default WhatsApp / social share image (1200×630 JPG). Override per route later via BaseLayout `ogImage`. */
export const defaultOgImage = '/images/og-default.jpg'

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
  | 'party'
  | 'faq'
  | 'contact'

/** Guest wedding-photo uploads unlock on the wedding calendar day (Colombia time). */
export function isGalleryUnlocked() {
  const unlockIso =
    import.meta.env.PUBLIC_GALLERY_UNLOCK_DATE || site.weddingDateIso
  const dayFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const today = dayFormat.format(new Date())
  const unlockDay = dayFormat.format(new Date(unlockIso))
  return today >= unlockDay
}
