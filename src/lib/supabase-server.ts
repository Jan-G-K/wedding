import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './supabase'

export function createServerSupabase(): SupabaseClient<Database> | null {
  const url = import.meta.env.PUBLIC_SUPABASE_URL
  const key =
    import.meta.env.SUPABASE_SERVICE_ROLE_KEY ||
    import.meta.env.PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key || url.includes('your-project')) {
    return null
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export function isSupabaseConfiguredServer() {
  return Boolean(createServerSupabase())
}
