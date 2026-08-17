import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import { prepareImageBytes } from '@/lib/image-upload'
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
  const filename = String(body.filename || path)
  const contentType =
    mediaType === 'video'
      ? resolveVideoContentType(filename, body.contentType)
      : body.contentType

  if (!path.startsWith('album/')) {
    return new Response(JSON.stringify({ error: 'invalid path' }), { status: 400 })
  }
  if (!tags.length) {
    return new Response(JSON.stringify({ error: 'tags required' }), { status: 400 })
  }

  let storagePath = path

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

  if (mediaType === 'image') {
    const { data: blob, error: downloadError } = await supabase.storage
      .from('wedding-photos')
      .download(path)
    if (downloadError || !blob) {
      return new Response(JSON.stringify({ error: downloadError?.message || 'download failed' }), {
        status: 500,
      })
    }
    try {
      const prepared = await prepareImageBytes(
        Buffer.from(await blob.arrayBuffer()),
        filename,
        contentType,
      )
      const finalPath = path.replace(/\.[^.]+$/, '') + '.jpg'
      const { error: uploadError } = await supabase.storage
        .from('wedding-photos')
        .upload(finalPath, prepared.bytes, {
          contentType: prepared.contentType,
          upsert: true,
          cacheControl: '3600',
        })
      if (uploadError) {
        return new Response(JSON.stringify({ error: uploadError.message }), { status: 500 })
      }
      if (finalPath !== path) {
        await supabase.storage.from('wedding-photos').remove([path])
      }
      storagePath = finalPath
    } catch (err) {
      return new Response(
        JSON.stringify({ error: err instanceof Error ? err.message : 'image processing failed' }),
        { status: 500 },
      )
    }
  }

  const { error } = await supabase.from('album_photos').insert({
    storage_path: storagePath,
    caption: caption || null,
    tags,
    media_type: mediaType,
  })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 201 })
}
