import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type Database = {
  public: {
    Tables: {
      rsvps: {
        Row: {
          id: string
          name: string
          email: string | null
          attending_ceremony: boolean
          attending_reception: boolean
          guest_count: number
          dietary_notes: string | null
          message: string | null
          language: string
          created_at: string
        }
        Insert: {
          name: string
          email?: string | null
          attending_ceremony: boolean
          attending_reception: boolean
          guest_count: number
          dietary_notes?: string | null
          message?: string | null
          language: string
        }
      }
      guestbook_entries: {
        Row: {
          id: string
          name: string
          message: string
          type: 'comment' | 'song_wish'
          approved: boolean
          created_at: string
        }
        Insert: {
          name: string
          message: string
          type: 'comment' | 'song_wish'
          approved?: boolean
        }
        Update: {
          name?: string
          message?: string
          type?: 'comment' | 'song_wish'
          approved?: boolean
        }
      }
      photos: {
        Row: {
          id: string
          uploader_name: string
          storage_path: string
          caption: string | null
          approved: boolean
          created_at: string
        }
        Insert: {
          uploader_name: string
          storage_path: string
          caption?: string | null
        }
      }
    }
  }
}

let browserClient: SupabaseClient<Database> | null = null

export function getSupabase() {
  const url = import.meta.env.PUBLIC_SUPABASE_URL
  const anon = import.meta.env.PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon || url.includes('your-project')) {
    return null
  }
  if (!browserClient) {
    browserClient = createClient<Database>(url, anon)
  }
  return browserClient
}

export function isSupabaseConfigured() {
  return Boolean(getSupabase())
}
