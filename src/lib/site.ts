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
  contactEmail: 'hello@example.com',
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
    iban: 'CO00 0000 0000 0000 0000 0000',
    bic: 'XXXXXX00',
    accountName: 'Jan & Mafe',
  },
  cultures: ['German', 'Colombian'] as const,
}

export const navKeys = [
  'home',
  'story',
  'location',
  'party',
  'guestbook',
  'gallery',
  'rsvp',
] as const

export const navRoutes: Record<(typeof navKeys)[number], string> = {
  home: '',
  story: 'story',
  location: 'location',
  party: 'party',
  guestbook: 'guestbook',
  gallery: 'gallery',
  rsvp: 'rsvp',
}

export function pathFor(lang: Lang, route = '') {
  const clean = route.replace(/^\/+|\/+$/g, '')
  return clean ? `/${lang}/${clean}` : `/${lang}/`
}

export function isGalleryUnlocked() {
  const unlock =
    import.meta.env.PUBLIC_GALLERY_UNLOCK_DATE || site.weddingDateIso
  return Date.now() >= new Date(unlock).getTime()
}
