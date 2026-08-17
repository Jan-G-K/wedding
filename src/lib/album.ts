import type { Lang } from './site'
import { createServerSupabase } from './supabase-server'

export type AlbumTag = {
  slug: string
  label_en: string
  label_de: string
  label_es: string
  sort_order: number
}

export type AlbumPhoto = {
  id: string
  storage_path: string
  caption: string | null
  tags: string[]
  media_type: 'image' | 'video'
  created_at: string
  url: string
  sizeBytes?: number
}

export const DEFAULT_ALBUM_TAGS: AlbumTag[] = [
  {
    slug: 'vacation',
    label_en: 'Vacation',
    label_de: 'Urlaub',
    label_es: 'Vacaciones',
    sort_order: 1,
  },
  {
    slug: 'common',
    label_en: 'Common',
    label_de: 'Allgemein',
    label_es: 'Común',
    sort_order: 2,
  },
]

export function tagLabel(tag: AlbumTag, lang: Lang) {
  if (lang === 'de') return tag.label_de
  if (lang === 'es') return tag.label_es
  return tag.label_en
}

export function albumPublicUrl(storagePath: string) {
  const supabase = createServerSupabase()
  if (!supabase) return ''
  const { data } = supabase.storage.from('wedding-photos').getPublicUrl(storagePath)
  return data.publicUrl
}

export function sanitizeAlbumFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120)
}

export function slugifyTag(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export async function listAlbumTags(): Promise<AlbumTag[]> {
  const supabase = createServerSupabase()
  if (!supabase) return DEFAULT_ALBUM_TAGS

  const { data, error } = await supabase
    .from('album_tags')
    .select('slug, label_en, label_de, label_es, sort_order')
    .order('sort_order', { ascending: true })

  if (error) return DEFAULT_ALBUM_TAGS

  if (!data?.length) {
    const { error: seedError } = await supabase.from('album_tags').insert(
      DEFAULT_ALBUM_TAGS.map(({ slug, label_en, label_de, label_es, sort_order }) => ({
        slug,
        label_en,
        label_de,
        label_es,
        sort_order,
      })),
    )
    if (!seedError) {
      const { data: seeded } = await supabase
        .from('album_tags')
        .select('slug, label_en, label_de, label_es, sort_order')
        .order('sort_order', { ascending: true })
      if (seeded?.length) return seeded as AlbumTag[]
    }
    return DEFAULT_ALBUM_TAGS
  }

  return data as AlbumTag[]
}

export async function listAlbumPhotos(tagSlug = 'all'): Promise<AlbumPhoto[]> {
  const supabase = createServerSupabase()
  if (!supabase) return []

  let query = supabase
    .from('album_photos')
    .select('id, storage_path, caption, tags, media_type, created_at')
    .order('created_at', { ascending: false })

  if (tagSlug && tagSlug !== 'all') {
    query = query.contains('tags', [tagSlug])
  }

  const { data, error } = await query
  if (error || !data) return []

  return data.map((row) => ({
    id: row.id,
    storage_path: row.storage_path,
    caption: row.caption,
    tags: Array.isArray(row.tags) ? row.tags : [],
    media_type: row.media_type === 'video' ? 'video' : 'image',
    created_at: row.created_at,
    url: albumPublicUrl(row.storage_path),
  }))
}
