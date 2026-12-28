import type { APIRoute } from 'astro'
import { createServerSupabase } from '@/lib/supabase-server'
import { isAlbumImageFile, prepareImageBytes, prepareImageUpload } from '@/lib/image-upload'
import { isGalleryUnlocked } from '@/lib/site'
import { getWeddingSettings } from '@/lib/site-content'
import { isVideoFile } from '@/lib/video'

function isGuestPhotoFile(value: FormDataEntryValue): value is File {
  if (!(value instanceof File) || value.size <= 0) return false
  if (isVideoFile(value.name, value.type)) return false
  return isAlbumImageFile(value.name, value.type)
}

const PHOTOS_PER_PAGE = 12

export const GET: APIRoute = async ({ url }) => {
  const pageParam = url.searchParams.get('page')
  const paginated = pageParam !== null
  let page = 1
  if (paginated) {
    if (!/^[1-9]\d{0,5}$/.test(pageParam)) {
      return new Response(JSON.stringify({ error: 'invalid page' }), { status: 400 })
    }
    page = Number(pageParam)
  }

  const respond = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    })
  const empty = () =>
    respond(
      paginated
        ? { photos: [], page: 1, pageSize: PHOTOS_PER_PAGE, total: 0, totalPages: 0 }
        : { photos: [] },
    )

  const { weddingAt, timeZone } = await getWeddingSettings()
  if (!isGalleryUnlocked(weddingAt, timeZone)) return empty()

  const supabase = createServerSupabase()
  if (!supabase) return empty()

  const fetchPage = (requestedPage: number) => {
    const query = supabase
      .from('photos')
      .select('id, storage_path, created_at', paginated ? { count: 'exact' } : undefined)
      .eq('approved', true)
      .order('created_at', { ascending: false })
    if (!paginated) return query
    const from = (requestedPage - 1) * PHOTOS_PER_PAGE
    return query.order('id', { ascending: false }).range(from, from + PHOTOS_PER_PAGE - 1)
  }

  let result = await fetchPage(page)
  if (paginated && result.error?.code === 'PGRST103') {
    const { count, error: countError } = await supabase
      .from('photos')
      .select('id', { count: 'exact', head: true })
      .eq('approved', true)
    if (countError) {
      return new Response(JSON.stringify({ error: countError.message }), { status: 500 })
    }
    page = Math.max(1, Math.ceil((count ?? 0) / PHOTOS_PER_PAGE))
    result = await fetchPage(page)
  }

  const { data, error, count } = result
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  const photos = (data ?? []).map((photo) => {
    const { data: urlData } = supabase.storage
      .from('wedding-photos')
      .getPublicUrl(photo.storage_path)
    return { id: photo.id, storage_path: photo.storage_path, url: urlData.publicUrl }
  })

  if (!paginated) return respond({ photos })
  const total = count ?? photos.length
  return respond({
    photos,
    page,
    pageSize: PHOTOS_PER_PAGE,
    total,
    totalPages: Math.ceil(total / PHOTOS_PER_PAGE),
  })
}

const BUCKET = 'wedding-photos'
const MAX_DIRECT_UPLOAD_BYTES = 50 * 1024 * 1024
const PENDING_PATH = /^guest-pending\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function logError(context: string, err: unknown) {
  const message =
    err && typeof err === 'object' && 'message' in err ? String(err.message) : String(err)
  console.error(context, message)
}

async function handleDirectUpload(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createServerSupabase>>,
) {
  let body: Record<string, unknown>
  try {
    const parsed: unknown = await request.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return json({ error: 'invalid json' }, 400)
    }
    body = parsed as Record<string, unknown>
  } catch {
    return json({ error: 'invalid json' }, 400)
  }

  const filename = typeof body.filename === 'string' && body.filename ? body.filename : 'photo.jpg'
  const contentType = typeof body.contentType === 'string' ? body.contentType : ''
  if (isVideoFile(filename, contentType) || !isAlbumImageFile(filename, contentType)) {
    return json({ error: 'unsupported file' }, 400)
  }

  const storage = supabase.storage.from(BUCKET)

  if (body.action === 'sign') {
    const size = body.size
    if (typeof size !== 'number' || !Number.isFinite(size) || size <= 0) {
      return json({ error: 'missing fields' }, 400)
    }
    if (size > MAX_DIRECT_UPLOAD_BYTES) {
      return json({ error: 'file too large' }, 413)
    }
    const path = `guest-pending/${crypto.randomUUID()}`
    const { data, error } = await storage.createSignedUploadUrl(path)
    if (error || !data) {
      logError('photos sign', error)
      return json({ error: 'upload failed' }, 500)
    }
    return json({ path, signedUrl: data.signedUrl })
  }

  if (body.action !== 'finalize') {
    return json({ error: 'invalid action' }, 400)
  }

  const pendingPath = typeof body.path === 'string' ? body.path : ''
  const match = PENDING_PATH.exec(pendingPath)
  if (!match) return json({ error: 'invalid path' }, 400)

  const { data: blob, error: downloadError } = await storage.download(pendingPath)
  if (downloadError || !blob) {
    logError('photos download', downloadError)
    return json({ error: 'upload failed' }, 400)
  }

  let finalPath = ''
  let stored = false
  try {
    if (blob.size <= 0 || blob.size > MAX_DIRECT_UPLOAD_BYTES) {
      throw new Error('Invalid file size')
    }
    const prepared = await prepareImageBytes(
      Buffer.from(await blob.arrayBuffer()),
      filename,
      contentType,
    )
    const safeName = prepared.filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-120)
    finalPath = `guest/${Date.now()}-${match[1]}-${safeName}`
    const { error: uploadError } = await storage.upload(finalPath, prepared.bytes, {
      contentType: prepared.contentType,
    })
    if (uploadError) throw uploadError
    stored = true

    const { error: insertError } = await supabase.from('photos').insert({
      uploader_name: '',
      storage_path: finalPath,
      caption: null,
      approved: true,
    })
    if (insertError) throw insertError
    return json({ ok: true }, 201)
  } catch (err) {
    logError('photos finalize', err)
    if (stored) await storage.remove([finalPath])
    return json({ error: 'upload failed' }, 500)
  } finally {
    const { error } = await storage.remove([pendingPath])
    if (error) logError('photos cleanup', error)
  }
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

  if ((request.headers.get('content-type') || '').toLowerCase().includes('application/json')) {
    try {
      return await handleDirectUpload(request, supabase)
    } catch (err) {
      logError('photos direct upload', err)
      return json({ error: 'upload failed' }, 500)
    }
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
