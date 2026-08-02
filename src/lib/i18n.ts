import en from '../i18n/en.json'
import de from '../i18n/de.json'
import es from '../i18n/es.json'
import { languages, type Lang } from './site'

const dictionaries = { en, de, es } as const

export type Dictionary = typeof en

export function isLang(value: string): value is Lang {
  return (languages as readonly string[]).includes(value)
}

export function getDictionary(lang: Lang): Dictionary {
  return dictionaries[lang]
}

export function t(
  dict: Dictionary,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const parts = key.split('.')
  let current: unknown = dict
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part]
    } else {
      return key
    }
  }
  if (typeof current !== 'string') return key
  if (!vars) return current
  return Object.entries(vars).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    current,
  )
}
