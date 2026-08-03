import type { APIRoute } from 'astro'
import { isAdminRequest } from '@/lib/admin-auth'
import { getAuthorizeUrl, isSpotifyConfigured } from '@/lib/spotify'

export const GET: APIRoute = async ({ request, url, redirect }) => {
  if (!isAdminRequest(request)) {
    return redirect('/admin?lang=de&tab=spotify&err=spotify_auth')
  }
  if (!isSpotifyConfigured()) {
    return redirect('/admin?lang=de&tab=spotify&err=spotify_config')
  }

  const authorizeUrl = getAuthorizeUrl(url, 'admin-connect')
  if (!authorizeUrl) {
    return redirect('/admin?lang=de&tab=spotify&err=spotify_config')
  }

  return redirect(authorizeUrl)
}
