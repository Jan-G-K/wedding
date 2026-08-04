/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL?: string
  readonly PUBLIC_SUPABASE_ANON_KEY?: string
  readonly PUBLIC_GALLERY_UNLOCK_DATE?: string
  readonly SUPABASE_SERVICE_ROLE_KEY?: string
  readonly ADMIN_PASSWORD?: string
  readonly RESEND_API_KEY?: string
  readonly CONTACT_NOTIFY_TO?: string
  readonly CONTACT_FROM_EMAIL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
