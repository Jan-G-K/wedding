import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { Lang } from '@/lib/site'

const labels: Record<Lang, string> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
}

const codes: Lang[] = ['en', 'de', 'es']

export function LanguageSwitcher({
  lang,
  pathWithoutLang,
  ariaLabel,
  light = false,
  tone = 'default',
}: {
  lang: Lang
  pathWithoutLang: string
  ariaLabel: string
  light?: boolean
  tone?: 'default' | 'invitation'
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const suffix = useMemo(() => {
    const clean = pathWithoutLang.replace(/^\/+|\/+$/g, '')
    return clean ? `/${clean}` : '/'
  }, [pathWithoutLang])

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent | PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const invitation = tone === 'invitation' && !light

  const triggerClass = light
    ? 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-base font-semibold text-[#e8d5b5] hover:bg-white/10'
    : invitation
      ? 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-base font-semibold text-[#a85d6c] hover:bg-[#f3e4d6]/70'
      : 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-base font-semibold text-sage-dark hover:bg-sage/10'

  const menuClass = light
    ? 'absolute right-0 z-[100] mt-1 min-w-[9.5rem] overflow-hidden rounded-lg border border-white/15 bg-[#1c2620] py-1 shadow-lg'
    : invitation
      ? 'absolute right-0 z-[100] mt-1 min-w-[9.5rem] overflow-hidden rounded-lg border border-[#e8d5c8] bg-[#fffaf6] py-1 shadow-[0_16px_40px_-18px_rgba(61,44,46,0.45)]'
      : 'absolute right-0 z-[100] mt-1 min-w-[9.5rem] overflow-hidden rounded-lg border border-line bg-paper py-1 shadow-lg'

  const optionBase = light
    ? 'flex min-h-11 items-center gap-2 px-3 text-base text-[#f7f1e8]/90 hover:bg-white/10 hover:text-[#f7f1e8]'
    : invitation
      ? 'flex min-h-11 items-center gap-2 px-3 text-base text-[#6d5659] hover:bg-[#f3e4d6]/80 hover:text-[#3d2c2e]'
      : 'flex min-h-11 items-center gap-2 px-3 text-base text-ink-muted hover:bg-sage/10 hover:text-ink'

  const optionActive = light
    ? 'flex min-h-11 items-center gap-2 bg-white/10 px-3 text-base font-semibold text-[#e8d5b5]'
    : invitation
      ? 'flex min-h-11 items-center gap-2 bg-[#f3e4d6] px-3 text-base font-semibold text-[#a85d6c]'
      : 'flex min-h-11 items-center gap-2 bg-sage/10 px-3 text-base font-semibold text-sage-dark'

  return (
    <div ref={rootRef} className="relative z-[100]" lang={lang}>
      <button
        type="button"
        className={triggerClass}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{lang.toUpperCase()}</span>
        <span className="sr-only">{labels[lang]}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 8"
          className={`h-2.5 w-2.5 opacity-80 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
        >
          <path
            d="M1 1.5 6 6.5 11 1.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={menuClass}
        >
          {codes.map((code) => {
            const href = `/${code}${suffix === '/' ? '/' : suffix}`
            const active = code === lang
            return (
              <li key={code} role="option" aria-selected={active}>
                <a
                  href={href}
                  lang={code}
                  className={active ? optionActive : optionBase}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className="w-7 font-semibold tracking-wide">{code.toUpperCase()}</span>
                  <span>{labels[code]}</span>
                </a>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
