import type { APIRoute } from 'astro'
import { createServerSupabase } from '@/lib/supabase-server'
import { prepareImageUpload } from '@/lib/image-upload'
import { isGalleryUnlocked } from '@/lib/site'
import { getWeddingAtIso } from '@/lib/site-content'

export const GET: APIRoute = async () => {
  const weddingAt = await getWeddingAtIso()
  if (!isGalleryUnlocked(weddingAt)) {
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
    .select('id, uploader_name, storage_path, caption, created_at')
    .eq('approved', true)
    .order('created_at', { ascending: false })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  const photos = (data ?? []).map((photo) => {
    const { data: urlData } = supabase.storage
      .from('wedding-photos')
      .getPublicUrl(photo.storage_path)
    return { ...photo, url: urlData.publicUrl }
  })

  return new Response(JSON.stringify({ photos }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

export const POST: APIRoute = async ({ request }) => {
  const weddingAt = await getWeddingAtIso()
  if (!isGalleryUnlocked(weddingAt)) {
    return new Response(JSON.stringify({ error: 'locked' }), { status: 403 })
  }

  const supabase = createServerSupabase()
  if (!supabase) {
    return new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 })
  }

  const form = await request.formData()
  const uploader = String(form.get('name') || 'Guest').trim()
  const caption = String(form.get('caption') || '') || null
  const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0)

  if (!uploader || !files.length) {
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
        uploader_name: uploader,
        storage_path: path,
        caption,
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
