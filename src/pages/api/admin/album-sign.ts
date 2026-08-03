import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import { sanitizeAlbumFilename } from '@/lib/album'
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

  const filename = sanitizeAlbumFilename(String(body.filename || 'video.mp4'))
  const contentType = resolveVideoContentType(filename, body.contentType)
  if (!isVideoFile(filename, contentType)) {
    return new Response(JSON.stringify({ error: 'not a video' }), { status: 400 })
  }

  const path = `album/${Date.now()}-${filename}`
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
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )
}
