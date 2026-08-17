import type { APIRoute } from 'astro'
import { createServerSupabase } from '@/lib/supabase-server'
import { isAlbumImageFile, prepareImageUpload } from '@/lib/image-upload'
import { isGalleryUnlocked } from '@/lib/site'
import { getWeddingSettings } from '@/lib/site-content'
import { isVideoFile } from '@/lib/video'

function isGuestPhotoFile(value: FormDataEntryValue): value is File {
  if (!(value instanceof File) || value.size <= 0) return false
  if (isVideoFile(value.name, value.type)) return false
  return isAlbumImageFile(value.name, value.type)
}

export const GET: APIRoute = async () => {
  const { weddingAt, timeZone } = await getWeddingSettings()
  if (!isGalleryUnlocked(weddingAt, timeZone)) {
    return new Response(JSON.stringify({ photos: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ photos: [] }), { status: 200 })
  }

  const { data, error } = await supabase
    .from('photos')
    .select('id, storage_path, created_at')
    .eq('approved', true)
    .order('created_at', { ascending: false })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  const photos = (data ?? []).map((photo) => {
    const { data: urlData } = supabase.storage
      .from('wedding-photos')
      .getPublicUrl(photo.storage_path)
    return { id: photo.id, storage_path: photo.storage_path, url: urlData.publicUrl }
  })

  return new Response(JSON.stringify({ photos }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

export const POST: APIRoute = async ({ request }) => {
  const { weddingAt, timeZone } = await getWeddingSettings()
  if (!isGalleryUnlocked(weddingAt, timeZone)) {
    return new Response(JSON.stringify({ error: 'locked' }), { status: 403 })
  }

  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 })
  }

  const form = await request.formData()
  const files = form
    .getAll('files')
    .filter((f): f is File => isGuestPhotoFile(f))

  if (!files.length) {
    return new Response(JSON.stringify({ error: 'missing fields' }), { status: 400 })
  }

  try {
    for (const file of files) {
      const prepared = await prepareImageUpload(file)
      const safeName = prepared.filename.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = `guest/${Date.now()}-${safeName}`
      const { error: uploadError } = await supabase.storage
        .from('wedding-photos')
        .upload(path, prepared.bytes, { contentType: prepared.contentType })
      if (uploadError) throw uploadError

      const { error: insertError } = await supabase.from('photos').insert({
        uploader_name: '',
        storage_path: path,
        caption: null,
        approved: true,
      })
      if (insertError) {
        await supabase.storage.from('wedding-photos').remove([path])
        throw insertError
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'upload failed'
    return new Response(JSON.stringify({ error: message }), { status: 500 })
  }

  return new Response(JSON.stringify({ ok: true }), { status: 201 })
}
