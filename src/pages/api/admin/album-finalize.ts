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

  let body: {
    path?: string
    caption?: string
    tags?: string[]
    media_type?: string
    contentType?: string
    filename?: string
  }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid json' }), { status: 400 })
  }

  const path = String(body.path || '').trim()
  const tags = Array.isArray(body.tags)
    ? body.tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean)
    : []
  const caption = String(body.caption || '').trim()
  const mediaType = body.media_type === 'video' ? 'video' : 'image'
  const contentType =
    mediaType === 'video'
      ? resolveVideoContentType(String(body.filename || path), body.contentType)
      : undefined

  if (!path.startsWith('album/')) {
    return new Response(JSON.stringify({ error: 'invalid path' }), { status: 400 })
  }
  if (!tags.length) {
    return new Response(JSON.stringify({ error: 'tags required' }), { status: 400 })
  }

  // Ensure the stored object has a playable Content-Type (signed PUT often stores octet-stream).
  if (mediaType === 'video' && contentType) {
    try {
      const { data: blob, error: downloadError } = await supabase.storage
        .from('wedding-photos')
        .download(path)
      if (!downloadError && blob) {
        await supabase.storage.from('wedding-photos').upload(path, blob, {
          contentType,
          upsert: true,
          cacheControl: '3600',
        })
      }
    } catch {
      // Keep the original upload if metadata rewrite fails.
    }
  }

  const { error } = await supabase.from('album_photos').insert({
    storage_path: path,
    caption: caption || null,
    tags,
    media_type: mediaType,
  })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 201 })
}
