import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import vercel from '@astrojs/vercel'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://mafe-jan.vercel.app',
  output: 'server',
  adapter: vercel(),
  integrations: [react()],
  i18n: {
    defaultLocale: 'es',
    locales: ['en', 'de', 'es'],
    routing: 'manual',
  },
  vite: {
    plugins: [tailwindcss()],
    // Ensure react-dom/client is pre-bundled in dev. Without this, Vite can serve the
    // raw CJS entry and every React island fails with "createRoot is not exported".
    optimizeDeps: {
      include: [
        'react',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-dom',
        'react-dom/client',
        '@astrojs/react/client.js',
      ],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
  },
})
