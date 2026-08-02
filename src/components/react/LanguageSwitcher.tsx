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
}: {
  lang: Lang
  pathWithoutLang: string
  ariaLabel: string
}) {
  const suffix = useMemo(() => {
    const clean = pathWithoutLang.replace(/^\/+|\/+$/g, '')
    return clean ? `/${clean}` : '/'
  }, [pathWithoutLang])

  return (
    <div
      className="flex items-center gap-1 text-sm"
      role="navigation"
      aria-label={ariaLabel}
    >
      {(['en', 'de', 'es'] as Lang[]).map((code) => (
        <a
          key={code}
          href={`/${code}${suffix === '/' ? '/' : suffix}`}
          className={
            code === lang
              ? 'rounded px-2 py-1 font-semibold text-sage'
              : 'rounded px-2 py-1 text-ink-muted hover:text-ink'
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
