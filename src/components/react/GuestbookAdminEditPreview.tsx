import { useEffect, useState } from 'react'
import { GuestbookCard } from './GuestbookCard'
import {
  DEFAULT_GUESTBOOK_STYLE,
  normalizeGuestbookStyle,
  type GuestbookStyle,
} from '@/lib/guestbook'
import '@/styles/guestbook-card.css'

const FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=Cinzel:wght@400;500&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Great+Vibes&family=Josefin+Sans:wght@400;500&family=Lora:ital,wght@0,500;0,600;1,500&family=Playfair+Display:wght@400;500;600&display=swap'

type Props = {
  previewLabel: string
  nameFallback: string
  messageFallback: string
}

function readFormState(): { name: string; message: string; style: GuestbookStyle } {
  const name = (document.getElementById('edit-name') as HTMLInputElement | null)?.value || ''
  const message = (document.getElementById('edit-message') as HTMLTextAreaElement | null)?.value || ''
  const style = normalizeGuestbookStyle({
    theme: (document.getElementById('edit-theme') as HTMLSelectElement | null)?.value,
    frame: (document.getElementById('edit-frame') as HTMLSelectElement | null)?.value,
    font: (document.getElementById('edit-font') as HTMLSelectElement | null)?.value,
    align: (document.getElementById('edit-align') as HTMLSelectElement | null)?.value,
    size: (document.getElementById('edit-size') as HTMLSelectElement | null)?.value,
  })
  return { name, message, style }
}

export function GuestbookAdminEditPreview({ previewLabel, nameFallback, messageFallback }: Props) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [style, setStyle] = useState<GuestbookStyle>(DEFAULT_GUESTBOOK_STYLE)

  useEffect(() => {
    const existing = document.getElementById('guestbook-admin-fonts')
    if (!existing) {
      const link = document.createElement('link')
      link.id = 'guestbook-admin-fonts'
      link.rel = 'stylesheet'
      link.href = FONT_HREF
      document.head.appendChild(link)
    }

    const sync = () => {
      const next = readFormState()
      setName(next.name)
      setMessage(next.message)
      setStyle(next.style)
    }

    const dialog = document.getElementById('edit-dialog')
    dialog?.addEventListener('input', sync)
    dialog?.addEventListener('change', sync)
    window.addEventListener('guestbook-edit-sync', sync)
    sync()

    return () => {
      dialog?.removeEventListener('input', sync)
      dialog?.removeEventListener('change', sync)
      window.removeEventListener('guestbook-edit-sync', sync)
    }
  }, [])

  return (
    <div className="guestbook-admin-preview">
      <p className="guestbook-admin-preview__label">{previewLabel}</p>
      <GuestbookCard
        name={name.trim() || nameFallback}
        message={message.trim() || messageFallback}
        style={style}
        preview
      />
    </div>
  )
}
