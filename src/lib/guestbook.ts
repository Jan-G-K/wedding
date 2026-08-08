export const guestbookThemes = [
  'sage',
  'gold',
  'rose',
  'ink',
  'sky',
  'terracotta',
  'lavender',
  'champagne',
] as const
export type GuestbookTheme = (typeof guestbookThemes)[number]

export const guestbookFrames = ['soft', 'line', 'ribbon', 'card', 'paper'] as const
export type GuestbookFrame = (typeof guestbookFrames)[number]

export const guestbookFonts = [
  'playfair',
  'cormorant',
  'lora',
  'fraunces',
  'josefin',
  'cinzel',
  'greatvibes',
  'caveat',
] as const
export type GuestbookFont = (typeof guestbookFonts)[number]

export const guestbookAligns = ['left', 'center'] as const
export type GuestbookAlign = (typeof guestbookAligns)[number]

export const guestbookSizes = ['cozy', 'standard', 'grand'] as const
export type GuestbookSize = (typeof guestbookSizes)[number]

export type GuestbookStyle = {
  theme: GuestbookTheme
  frame: GuestbookFrame
  font: GuestbookFont
  align: GuestbookAlign
  size: GuestbookSize
}

export const DEFAULT_GUESTBOOK_STYLE: GuestbookStyle = {
  theme: 'sage',
  frame: 'soft',
  font: 'playfair',
  align: 'left',
  size: 'standard',
}

export function normalizeGuestbookTheme(value: unknown): GuestbookTheme {
  return guestbookThemes.includes(value as GuestbookTheme)
    ? (value as GuestbookTheme)
    : DEFAULT_GUESTBOOK_STYLE.theme
}

export function normalizeGuestbookFrame(value: unknown): GuestbookFrame {
  return guestbookFrames.includes(value as GuestbookFrame)
    ? (value as GuestbookFrame)
    : DEFAULT_GUESTBOOK_STYLE.frame
}

export function normalizeGuestbookFont(value: unknown): GuestbookFont {
  return guestbookFonts.includes(value as GuestbookFont)
    ? (value as GuestbookFont)
    : DEFAULT_GUESTBOOK_STYLE.font
}

export function normalizeGuestbookAlign(value: unknown): GuestbookAlign {
  return guestbookAligns.includes(value as GuestbookAlign)
    ? (value as GuestbookAlign)
    : DEFAULT_GUESTBOOK_STYLE.align
}

export function normalizeGuestbookSize(value: unknown): GuestbookSize {
  return guestbookSizes.includes(value as GuestbookSize)
    ? (value as GuestbookSize)
    : DEFAULT_GUESTBOOK_STYLE.size
}

export function normalizeGuestbookStyle(raw: {
  theme?: unknown
  frame?: unknown
  font?: unknown
  align?: unknown
  size?: unknown
} | null | undefined): GuestbookStyle {
  return {
    theme: normalizeGuestbookTheme(raw?.theme),
    frame: normalizeGuestbookFrame(raw?.frame),
    font: normalizeGuestbookFont(raw?.font),
    align: normalizeGuestbookAlign(raw?.align),
    size: normalizeGuestbookSize(raw?.size),
  }
}

export function guestbookInitials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
  if (!parts.length) return '?'
  return parts.map((part) => part.charAt(0).toUpperCase()).join('')
}

export type GuestbookPublicEntry = {
  id: string
  name: string
  message: string
  created_at: string
  style: GuestbookStyle
}
