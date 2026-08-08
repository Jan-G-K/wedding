import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import { CHECKLIST_BUCKET, getChecklistFile } from '@/lib/checklist'
import { createServerSupabase } from '@/lib/supabase-server'

export const prerender = false

export const GET: APIRoute = async ({ request, url }) => {
  if (!isAdminRequest(request)) {
    return new Response('Unauthorized', { status: 401 })
  }
  const id = url.searchParams.get('id') || ''
  if (!id) return new Response('Missing id', { status: 400 })

  const file = await getChecklistFile(id)
  if (!file) return new Response('Not found', { status: 404 })

  const supabase = createServerSupabase()
  if (!supabase) return new Response('Supabase not configured', { status: 500 })

  const { data, error } = await supabase.storage.from(CHECKLIST_BUCKET).download(file.storage_path)
  if (error || !data) {
    return new Response(error?.message || 'Download failed', { status: 500 })
  }

  return new Response(data, {
    status: 200,
    headers: {
      'Content-Type': file.mime_type || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${file.file_name.replace(/"/g, '')}"`,
    },
  })
}
