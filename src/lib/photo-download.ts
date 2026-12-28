import type { Lang } from '@/lib/site'

const prefixes: Record<Lang, string> = {
  de: 'hochzeitsfoto',
  en: 'wedding-photo',
  es: 'foto-boda',
}

export function getPhotoDownload(photo: { id: string; url: string }, lang: Lang) {
  const url = new URL(photo.url)
  const extension = url.pathname.match(/\.(jpe?g|png|webp|gif|heic|heif|avif)$/i)?.[1].toLowerCase() || 'jpg'
  const id = photo.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'foto'
  const filename = `${prefixes[lang]}-${id}.${extension}`
  url.searchParams.set('download', filename)
  return { url: url.toString(), filename }
}
