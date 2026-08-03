import { defineMiddleware } from 'astro:middleware'
import { middleware as createI18nMiddleware } from 'astro:i18n'

const i18n = createI18nMiddleware({
  prefixDefaultLocale: true,
  redirectToDefaultLocale: false,
  fallbackType: 'redirect',
})

export const onRequest = defineMiddleware((context, next) => {
  const path = context.url.pathname
  // Keep admin + API outside locale-prefixed i18n routing
  if (path === '/admin' || path.startsWith('/admin/') || path.startsWith('/api/')) {
    return next()
  }
  return i18n(context, next)
})
