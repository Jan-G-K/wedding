import { useMemo } from 'react'
import type { Lang } from '@/lib/site'

const labels: Record<Lang, string> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
}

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
  const suffix = useMemo(() => {
    const clean = pathWithoutLang.replace(/^\/+|\/+$/g, '')
    return clean ? `/${clean}` : '/'
  }, [pathWithoutLang])

  return (
    <div
      className="flex items-center gap-0.5"
      role="navigation"
      aria-label={ariaLabel}
    >
      {(['en', 'de', 'es'] as Lang[]).map((code) => (
        <a
          key={code}
          href={`/${code}${suffix === '/' ? '/' : suffix}`}
          className={
            code === lang
              ? light
                ? 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2.5 text-base font-semibold text-[#e8d5b5]'
                : 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2.5 text-base font-semibold text-sage-dark'
              : light
                ? 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2.5 text-base text-[#f7f1e8]/85 hover:text-[#f7f1e8]'
                : 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2.5 text-base text-ink-muted hover:text-ink'
          }
          aria-current={code === lang ? 'page' : undefined}
          lang={code}
        >
          {code.toUpperCase()}
          <span className="sr-only"> {labels[code]}</span>
        </a>
      ))}
    </div>
  )
}
