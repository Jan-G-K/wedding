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

export async function prepareImageUpload(file: File): Promise<{
  bytes: Uint8Array
  contentType: string
  filename: string
}> {
  const originalName = file.name || 'photo.jpg'
  const input = Buffer.from(await file.arrayBuffer())

  if (isHeicLike({ name: originalName, type: file.type })) {
    const output = await convert({
      buffer: input,
      format: 'JPEG',
      quality: 0.92,
    })
    const converted = output instanceof Uint8Array ? Buffer.from(output) : Buffer.from(output as ArrayBuffer)
    return toWebJpeg(converted, originalName.replace(/\.(heic|heif)$/i, '.jpg'))
  }

  try {
    return await toWebJpeg(input, originalName)
  } catch {
    return {
      bytes: new Uint8Array(input),
      contentType: file.type || 'image/jpeg',
      filename: originalName,
    }
  }
}
