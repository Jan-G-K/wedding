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
}: {
  lang: Lang
  pathWithoutLang: string
  ariaLabel: string
  light?: boolean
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

  const triggerClass = light
    ? 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-base font-semibold text-[#e8d5b5] hover:bg-white/10'
    : 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-base font-semibold text-sage-dark hover:bg-sage/10'

  const menuClass = light
    ? 'absolute right-0 z-50 mt-1 min-w-[9.5rem] overflow-hidden rounded-lg border border-white/15 bg-[#1c2620] py-1 shadow-lg'
    : 'absolute right-0 z-50 mt-1 min-w-[9.5rem] overflow-hidden rounded-lg border border-line bg-paper py-1 shadow-lg'

  const optionBase = light
    ? 'flex min-h-11 items-center gap-2 px-3 text-base text-[#f7f1e8]/90 hover:bg-white/10 hover:text-[#f7f1e8]'
    : 'flex min-h-11 items-center gap-2 px-3 text-base text-ink-muted hover:bg-sage/10 hover:text-ink'

  const optionActive = light
    ? 'flex min-h-11 items-center gap-2 bg-white/10 px-3 text-base font-semibold text-[#e8d5b5]'
    : 'flex min-h-11 items-center gap-2 bg-sage/10 px-3 text-base font-semibold text-sage-dark'

  return (
    <div ref={rootRef} className="relative" lang={lang}>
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
