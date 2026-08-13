/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL?: string
  readonly PUBLIC_SUPABASE_ANON_KEY?: string
  readonly SUPABASE_SERVICE_ROLE_KEY?: string
  readonly ADMIN_PASSWORD?: string
  readonly ADMIN_USERNAME?: string
  readonly ADMIN_USER_2?: string
  readonly ADMIN_PASSWORD_2?: string
  readonly ADMIN_SESSION_SECRET?: string
  readonly RESEND_API_KEY?: string
  readonly CONTACT_NOTIFY_TO?: string
  readonly CONTACT_FROM_EMAIL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
