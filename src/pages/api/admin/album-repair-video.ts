import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import { createServerSupabase } from '@/lib/supabase-server'
import { resolveVideoContentType } from '@/lib/video'

export const POST: APIRoute = async ({ request }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  }

  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 })
  }

  let body: { id?: string }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid json' }), { status: 400 })
  }

  const id = String(body.id || '').trim()
  if (!id) {
    return new Response(JSON.stringify({ error: 'missing id' }), { status: 400 })
  }

  const { data: row, error: loadError } = await supabase
    .from('album_photos')
    .select('id, storage_path, media_type')
    .eq('id', id)
    .maybeSingle()

  if (loadError || !row) {
    return new Response(JSON.stringify({ error: loadError?.message || 'not found' }), { status: 404 })
  }
  if (row.media_type !== 'video') {
    return new Response(JSON.stringify({ error: 'not a video' }), { status: 400 })
  }

  const contentType = resolveVideoContentType(row.storage_path)
  const { data: blob, error: downloadError } = await supabase.storage
    .from('wedding-photos')
    .download(row.storage_path)

  if (downloadError || !blob) {
    return new Response(JSON.stringify({ error: downloadError?.message || 'download failed' }), {
      status: 500,
    })
  }

  const { error: uploadError } = await supabase.storage.from('wedding-photos').upload(row.storage_path, blob, {
    contentType,
    upsert: true,
    cacheControl: '3600',
  })

  if (uploadError) {
    return new Response(JSON.stringify({ error: uploadError.message }), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true, contentType }), { status: 200 })
}
