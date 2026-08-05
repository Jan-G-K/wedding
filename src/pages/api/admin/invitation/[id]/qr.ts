import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import { isLang } from '@/lib/i18n'
import {
  getInvitationWithZusage,
  invitationDownloadFilename,
  invitationPublicUrl,
  invitationQrImageUrl,
  isInvitationId,
} from '@/lib/invitations'

export const GET: APIRoute = async ({ params, request, url }) => {
  if (!isAdminRequest(request)) {
    return new Response('Unauthorized', { status: 401 })
  }

  const id = String(params.id || '')
  if (!isInvitationId(id)) {
    return new Response('Not found', { status: 404 })
  }

  const langParam = url.searchParams.get('lang') || 'en'
  const lang = isLang(langParam) ? langParam : 'en'

  const invitation = await getInvitationWithZusage(id)
  if (!invitation) {
    return new Response('Not found', { status: 404 })
  }

  const origin = new URL(request.url).origin
  const invitationUrl = invitationPublicUrl(lang, id, origin)
  const qrUrl = invitationQrImageUrl(invitationUrl, 800)
  const filename = invitationDownloadFilename(invitation.names, id)

  const qrResponse = await fetch(qrUrl)
  if (!qrResponse.ok) {
    return new Response('QR fetch failed', { status: 502 })
  }

  const bytes = await qrResponse.arrayBuffer()

  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, max-age=3600',
    },
  })
}
