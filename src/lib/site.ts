export const languages = ['en', 'de', 'es'] as const
export type Lang = (typeof languages)[number]

export const site = {
  partner1: 'Jan',
  partner2: 'Maria',
  monogram: 'J & M',
  weddingDateIso: '2027-06-15T15:00:00+02:00',
  city: 'Barcelona',
  country: 'Spain',
  contactEmail: 'hello@example.com',
  spotifyPlaylistUrl:
    'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO',
  maps: {
    ceremony: {
      name: 'Ceremony Venue',
      address: 'Plaça de Sant Jaume, 08002 Barcelona, Spain',
      embedUrl:
        'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2993.5!2d2.176!3d41.382!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12a4a2f1b0c!2sPla%C3%A7a%20de%20Sant%20Jaume!5e0!3m2!1sen!2ses!4v1',
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=Pla%C3%A7a+de+Sant+Jaume,+Barcelona',
    },
    reception: {
      name: 'Reception Venue',
      address: 'Carrer de Mallorca, 08013 Barcelona, Spain',
      embedUrl:
        'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2993!2d2.17!3d41.39!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0!2zNDHCsDIzJzI0LjAiTiAywrAxMCcwMC4wIkU!5e0!3m2!1sen!2ses!4v1',
      directionsUrl:
        'https://www.google.com/maps/dir/?api=1&destination=Carrer+de+Mallorca,+Barcelona',
    },
  },
  gifts: {
    iban: 'ES00 0000 0000 0000 0000 0000',
    bic: 'XXXXXX00',
    accountName: 'Jan & Maria',
  },
  cultures: ['German', 'Spanish'] as const,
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
