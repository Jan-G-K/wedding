import convert from 'heic-convert'
import sharp from 'sharp'

const MAX_EDGE = 2000
const JPEG_QUALITY = 82

export function isHeicLike(file: { name?: string; type?: string }) {
  const name = (file.name || '').toLowerCase()
  const type = (file.type || '').toLowerCase()
  return (
    type.includes('heic') ||
    type.includes('heif') ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  )
}

export function isAlbumImageFile(name: string, type = '') {
  const lower = name.toLowerCase()
  const mime = type.toLowerCase()
  if (mime.startsWith('video/')) return false
  return (
    mime.startsWith('image/') ||
    isHeicLike({ name, type }) ||
    ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif'].some((ext) => lower.endsWith(ext))
  )
}

export function resolveImageContentType(filename: string, type?: string) {
  const mime = String(type || '').toLowerCase().trim()
  if (mime.startsWith('image/')) return mime
  const lower = filename.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.gif')) return 'image/gif'
  if (lower.endsWith('.heic')) return 'image/heic'
  if (lower.endsWith('.heif')) return 'image/heif'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  return 'image/jpeg'
}

async function toWebJpeg(input: Buffer, originalName: string) {
  const base = originalName.replace(/\.[^.]+$/, '') || 'photo'
  const bytes = await sharp(input)
    .rotate()
    .resize({
      width: MAX_EDGE,
      height: MAX_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
    .toBuffer()

  return {
    bytes: new Uint8Array(bytes),
    contentType: 'image/jpeg',
    filename: `${base}.jpg`,
  }
}

export async function prepareImageBytes(
  input: Buffer,
  originalName: string,
  type?: string,
): Promise<{
  bytes: Uint8Array
  contentType: string
  filename: string
}> {
  const name = originalName || 'photo.jpg'

  if (isHeicLike({ name, type })) {
    const output = await convert({
      buffer: input,
      format: 'JPEG',
      quality: 0.92,
    })
    const converted = output instanceof Uint8Array ? Buffer.from(output) : Buffer.from(output as ArrayBuffer)
    return toWebJpeg(converted, name.replace(/\.(heic|heif)$/i, '.jpg'))
  }

  try {
    return await toWebJpeg(input, name)
  } catch {
    return {
      bytes: new Uint8Array(input),
      contentType: type || 'image/jpeg',
      filename: name,
    }
  }
}

export async function prepareImageUpload(file: File): Promise<{
  bytes: Uint8Array
  contentType: string
  filename: string
}> {
  const originalName = file.name || 'photo.jpg'
  const input = Buffer.from(await file.arrayBuffer())
  return prepareImageBytes(input, originalName, file.type)
}
