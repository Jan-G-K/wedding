import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import { sanitizeAlbumFilename } from '@/lib/album'
import { isAlbumImageFile, resolveImageContentType } from '@/lib/image-upload'
import { createServerSupabase } from '@/lib/supabase-server'
import { isVideoFile, resolveVideoContentType } from '@/lib/video'

export const POST: APIRoute = async ({ request }) => {
  if (!isAdminRequest(request)) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
  }

  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 })
  }

  let body: { filename?: string; contentType?: string }
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'invalid json' }), { status: 400 })
  }

  const rawName = String(body.filename || '')
  const filename = sanitizeAlbumFilename(rawName || 'upload.bin')
  const video = isVideoFile(filename, body.contentType)
  const image = !video && isAlbumImageFile(filename, body.contentType || '')
  if (!video && !image) {
    return new Response(JSON.stringify({ error: 'unsupported file' }), { status: 400 })
  }

  const mediaType = video ? 'video' : 'image'
  const contentType = video
    ? resolveVideoContentType(filename, body.contentType)
    : resolveImageContentType(filename, body.contentType)
  const path = `album/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${filename}`
  const { data, error } = await supabase.storage
    .from('wedding-photos')
    .createSignedUploadUrl(path)

  if (error || !data) {
    return new Response(JSON.stringify({ error: error?.message || 'sign failed' }), { status: 500 })
  }

  return new Response(
    JSON.stringify({
      path: data.path || path,
      token: data.token,
      signedUrl: data.signedUrl,
      contentType,
      mediaType,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )
}
