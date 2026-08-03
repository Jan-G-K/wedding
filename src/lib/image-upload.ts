import convert from 'heic-convert'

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

export async function prepareImageUpload(file: File): Promise<{
  bytes: Uint8Array
  contentType: string
  filename: string
}> {
  const originalName = file.name || 'photo.jpg'
  const input = Buffer.from(await file.arrayBuffer())

  if (!isHeicLike({ name: originalName, type: file.type })) {
    return {
      bytes: new Uint8Array(input),
      contentType: file.type || 'image/jpeg',
      filename: originalName,
    }
  }

  const output = await convert({
    buffer: input,
    format: 'JPEG',
    quality: 0.92,
  })
  const bytes = output instanceof Uint8Array ? output : new Uint8Array(output as ArrayBuffer)
  const base = originalName.replace(/\.(heic|heif)$/i, '') || 'photo'

  return {
    bytes,
    contentType: 'image/jpeg',
    filename: `${base}.jpg`,
  }
}
