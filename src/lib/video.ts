export function isVideoFile(name: string, type = '') {
  const lower = name.toLowerCase()
  const mime = type.toLowerCase()
  return (
    mime.startsWith('video/') ||
    lower.endsWith('.mp4') ||
    lower.endsWith('.mov') ||
    lower.endsWith('.webm') ||
    lower.endsWith('.m4v')
  )
}

export function resolveVideoContentType(filename: string, type?: string) {
  const mime = String(type || '').toLowerCase().trim()
  if (mime.startsWith('video/')) return mime
  const lower = filename.toLowerCase()
  if (lower.endsWith('.mov')) return 'video/quicktime'
  if (lower.endsWith('.webm')) return 'video/webm'
  if (lower.endsWith('.m4v')) return 'video/mp4'
  if (lower.endsWith('.mp4')) return 'video/mp4'
  return 'video/mp4'
}

export function guessVideoMimeFromPath(path: string) {
  return resolveVideoContentType(path)
}
