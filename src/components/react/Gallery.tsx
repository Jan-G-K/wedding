import { useEffect, useState, type FormEvent } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { getSupabase } from '@/lib/supabase'
import { Dialog } from './Lightbox'

type Photo = {
  id: string
  uploader_name: string
  storage_path: string
  caption: string | null
  url?: string
}

type UploadLabels = {
  name: string
  caption: string
  file: string
  submit: string
  success: string
  error: string
  unavailable: string
}

export function PhotoUpload({
  unlocked,
  lockedMessage,
  labels,
}: {
  unlocked: boolean
  lockedMessage: string
  labels: UploadLabels
}) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'unavailable'>('idle')

  if (!unlocked) {
    return (
      <p className="rounded-lg border border-line bg-paper-warm p-4 text-ink-muted">
        {lockedMessage}
      </p>
    )
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const supabase = getSupabase()
    if (!supabase) {
      setStatus('unavailable')
      return
    }

    const form = new FormData(event.currentTarget)
    const fileInput = event.currentTarget.elements.namedItem('files')
    const files =
      fileInput instanceof HTMLInputElement && fileInput.files
        ? Array.from(fileInput.files)
        : []
    if (!files.length) return

    setStatus('loading')
    const uploader = String(form.get('name') || 'Guest')
    const caption = String(form.get('caption') || '') || null

    try {
      for (const file of files) {
        const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
        const { error: uploadError } = await supabase.storage
          .from('wedding-photos')
          .upload(path, file)
        if (uploadError) throw uploadError
        const { error: insertError } = await supabase.from('photos').insert({
          uploader_name: uploader,
          storage_path: path,
          caption,
        })
        if (insertError) throw insertError
      }
      setStatus('success')
      event.currentTarget.reset()
    } catch {
      setStatus('error')
    }
  }

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="space-y-2">
        <Label htmlFor="uploader">{labels.name}</Label>
        <Input id="uploader" name="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="caption">{labels.caption}</Label>
        <Input id="caption" name="caption" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="files">{labels.file}</Label>
        <Input id="files" name="files" type="file" accept="image/*" multiple required />
      </div>
      {status === 'success' && <p className="text-sm text-sage-dark">{labels.success}</p>}
      {(status === 'error' || status === 'unavailable') && (
        <p className="text-sm text-red-700">
          {status === 'unavailable' ? labels.unavailable : labels.error}
        </p>
      )}
      <Button type="submit" disabled={status === 'loading'}>
        {labels.submit}
      </Button>
    </form>
  )
}

export function GalleryGrid({ emptyLabel }: { emptyLabel: string }) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [active, setActive] = useState<Photo | null>(null)

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) return
    void (async () => {
      const { data } = await supabase
        .from('photos')
        .select('id, uploader_name, storage_path, caption')
        .eq('approved', true)
        .order('created_at', { ascending: false })
      if (!data) return
      const withUrls = data.map((photo) => {
        const { data: urlData } = supabase.storage
          .from('wedding-photos')
          .getPublicUrl(photo.storage_path)
        return { ...photo, url: urlData.publicUrl }
      })
      setPhotos(withUrls)
    })()
  }, [])

  if (!photos.length) {
    return <p className="text-ink-muted">{emptyLabel}</p>
  }

  return (
    <>
      <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
        {photos.map((photo) => (
          <button
            key={photo.id}
            type="button"
            className="mb-4 block w-full overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
            onClick={() => setActive(photo)}
          >
            <img
              src={photo.url}
              alt={photo.caption || photo.uploader_name}
              className="w-full object-cover transition duration-300 hover:scale-[1.02]"
              loading="lazy"
            />
          </button>
        ))}
      </div>
      <Dialog
        open={Boolean(active)}
        onOpenChange={(open) => !open && setActive(null)}
        title={active?.caption || active?.uploader_name || ''}
      >
        {active?.url && (
          <img src={active.url} alt={active.caption || active.uploader_name} className="max-h-[70vh] w-full object-contain" />
        )}
      </Dialog>
    </>
  )
}
