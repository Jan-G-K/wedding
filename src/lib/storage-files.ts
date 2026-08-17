import { createServerSupabase } from '@/lib/supabase-server'
import type { Lang } from '@/lib/site'

function folderOf(path: string) {
  const index = path.lastIndexOf('/')
  return index === -1 ? '' : path.slice(0, index)
}

export async function getStorageObjectSizes(paths: string[]): Promise<Map<string, number>> {
  const sizes = new Map<string, number>()
  const unique = [...new Set(paths.map((path) => path.trim()).filter(Boolean))]
  if (!unique.length) return sizes

  const sb = createServerSupabase()
  if (!sb) return sizes

  const folders = [...new Set(unique.map(folderOf))]
  for (const folder of folders) {
    let offset = 0
    for (;;) {
      const { data, error } = await sb.storage.from('wedding-photos').list(folder || undefined, {
        limit: 1000,
        offset,
      })
      if (error || !data?.length) break
      for (const item of data) {
        if (!item.name || item.id == null) continue
        const size = Number(item.metadata?.size || 0)
        if (size <= 0) continue
        const fullPath = folder ? `${folder}/${item.name}` : item.name
        sizes.set(fullPath, size)
      }
      if (data.length < 1000) break
      offset += 1000
    }
  }

  return sizes
}

export function formatFileSize(bytes: number, lang: Lang) {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  const locale = lang === 'de' ? 'de-DE' : lang === 'es' ? 'es-CO' : 'en-GB'
  const formatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: bytes >= 1024 * 1024 ? 1 : 0,
  })
  if (bytes < 1024) return `${formatter.format(bytes)} B`
  if (bytes < 1024 * 1024) return `${formatter.format(Math.round(bytes / 1024))} KB`
  return `${formatter.format(bytes / (1024 * 1024))} MB`
}
