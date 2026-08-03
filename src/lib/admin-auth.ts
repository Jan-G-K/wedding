import { createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE_NAME = 'wedding_admin'
const MAX_AGE_SEC = 60 * 60 * 24 * 7 // 7 days

function adminSecret() {
  return String(import.meta.env.ADMIN_PASSWORD || '').trim()
}

export function isAdminConfigured() {
  return adminSecret().length >= 8
}

export function getAdminCookieName() {
  return COOKIE_NAME
}

export function createAdminToken(password: string): string | null {
  const secret = adminSecret()
  if (!secret || password !== secret) return null
  const exp = Date.now() + MAX_AGE_SEC * 1000
  const payload = `v1.${exp}`
  const sig = createHmac('sha256', secret).update(payload).digest('hex')
  return `${payload}.${sig}`
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  const secret = adminSecret()
  if (!secret || !token) return false
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [version, expRaw, sig] = parts
  if (version !== 'v1') return false
  const exp = Number(expRaw)
  if (!Number.isFinite(exp) || Date.now() > exp) return false
  const payload = `${version}.${expRaw}`
  const expected = createHmac('sha256', secret).update(payload).digest('hex')
  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  } catch {
    return false
  }
}

export function readAdminCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`))
  return match ? decodeURIComponent(match[1]) : null
}

export function isAdminRequest(request: Request) {
  const token = readAdminCookie(request.headers.get('cookie'))
  return verifyAdminToken(token)
}

export function adminSessionCookie(token: string) {
  const secure = import.meta.env.PROD ? '; Secure' : ''
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SEC}${secure}`
}

export function clearAdminSessionCookie() {
  const secure = import.meta.env.PROD ? '; Secure' : ''
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
}
