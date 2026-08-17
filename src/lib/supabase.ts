import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type Database = {
  public: {
    Tables: {
      invitations: {
        Row: {
          id: string
          names: string[]
          max_guests: number
          comes_from_other_continent: boolean
          link_sent: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          names: string[]
          max_guests: number
          comes_from_other_continent?: boolean
          link_sent?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          names?: string[]
          max_guests?: number
          comes_from_other_continent?: boolean
          link_sent?: boolean
          updated_at?: string
        }
      }
      zusagen: {
        Row: {
          id: string
          invitation_id: string
          attending_ceremony: boolean
          attending_reception: boolean
          not_attending: boolean
          guest_count: number
          dietary_notes: string | null
          message: string | null
          language: string
          submitted_at: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          invitation_id: string
          attending_ceremony?: boolean
          attending_reception?: boolean
          not_attending?: boolean
          guest_count?: number
          dietary_notes?: string | null
          message?: string | null
          language?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          attending_ceremony?: boolean
          attending_reception?: boolean
          not_attending?: boolean
          guest_count?: number
          dietary_notes?: string | null
          message?: string | null
          language?: string
          submitted_at?: string | null
          updated_at?: string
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
          spotify_track_id: string | null
          spotify_url: string | null
          style_theme: string
          style_frame: string
          style_ornament: string
          style_font: string
          style_align: string
          style_size: string
        }
        Insert: {
          name: string
          message: string
          type: 'comment' | 'song_wish'
          approved?: boolean
          spotify_track_id?: string | null
          spotify_url?: string | null
          style_theme?: string
          style_frame?: string
          style_ornament?: string
          style_font?: string
          style_align?: string
          style_size?: string
        }
        Update: {
          name?: string
          message?: string
          type?: 'comment' | 'song_wish'
          approved?: boolean
          spotify_track_id?: string | null
          spotify_url?: string | null
          style_theme?: string
          style_frame?: string
          style_ornament?: string
          style_font?: string
          style_align?: string
          style_size?: string
        }
      }
      contact_messages: {
        Row: {
          id: string
          full_name: string
          message: string
          reply_to: string
          language: string
          done: boolean
          created_at: string
        }
        Insert: {
          full_name: string
          message: string
          reply_to: string
          language?: string
          done?: boolean
        }
        Update: {
          full_name?: string
          message?: string
          reply_to?: string
          language?: string
          done?: boolean
        }
      }
      contact_mail_recipients: {
        Row: {
          id: string
          email: string
          label: string | null
          enabled: boolean
          created_at: string
        }
        Insert: {
          email: string
          label?: string | null
          enabled?: boolean
        }
        Update: {
          email?: string
          label?: string | null
          enabled?: boolean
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
          approved?: boolean
        }
      }
      album_tags: {
        Row: {
          slug: string
          label_en: string
          label_de: string
          label_es: string
          sort_order: number
          created_at: string
        }
        Insert: {
          slug: string
          label_en: string
          label_de: string
          label_es: string
          sort_order?: number
        }
        Update: {
          label_en?: string
          label_de?: string
          label_es?: string
          sort_order?: number
        }
      }
      album_photos: {
        Row: {
          id: string
          storage_path: string
          caption: string | null
          tags: string[]
          media_type: 'image' | 'video'
          created_at: string
        }
        Insert: {
          storage_path: string
          caption?: string | null
          tags?: string[]
          media_type?: 'image' | 'video'
        }
        Update: {
          caption?: string | null
          tags?: string[]
          media_type?: 'image' | 'video'
        }
      }
      spotify_connection: {
        Row: {
          id: number
          refresh_token: string
          access_token: string | null
          access_token_expires_at: string | null
          playlist_id: string | null
          playlist_name: string | null
          playlist_uri: string | null
          spotify_user_id: string | null
          updated_at: string
        }
        Insert: {
          id?: number
          refresh_token: string
          access_token?: string | null
          access_token_expires_at?: string | null
          playlist_id?: string | null
          playlist_name?: string | null
          playlist_uri?: string | null
          spotify_user_id?: string | null
          updated_at?: string
        }
        Update: {
          refresh_token?: string
          access_token?: string | null
          access_token_expires_at?: string | null
          playlist_id?: string | null
          playlist_name?: string | null
          playlist_uri?: string | null
          spotify_user_id?: string | null
          updated_at?: string
        }
      }
      site_settings: {
        Row: {
          id: number
          wedding_at: string
          wedding_timezone: string
          nav_order: unknown | null
          nav_hidden: unknown | null
          gift_iban: string | null
          gift_account_name: string | null
          gift_bic: string | null
          gift_purpose: string | null
          gift_co_account_name: string | null
          gift_co_bank_name: string | null
          gift_co_account_type: string | null
          gift_co_account_number: string | null
          gift_co_document_type: string | null
          gift_co_document_number: string | null
          gift_co_phone: string | null
          gift_co_email: string | null
          gift_co_llave: string | null
          gift_co_purpose: string | null
          updated_at: string
        }
        Insert: {
          id?: number
          wedding_at?: string
          wedding_timezone?: string
          nav_order?: unknown | null
          nav_hidden?: unknown | null
          gift_iban?: string | null
          gift_account_name?: string | null
          gift_bic?: string | null
          gift_purpose?: string | null
          gift_co_account_name?: string | null
          gift_co_bank_name?: string | null
          gift_co_account_type?: string | null
          gift_co_account_number?: string | null
          gift_co_document_type?: string | null
          gift_co_document_number?: string | null
          gift_co_phone?: string | null
          gift_co_email?: string | null
          gift_co_llave?: string | null
          gift_co_purpose?: string | null
          updated_at?: string
        }
        Update: {
          wedding_at?: string
          wedding_timezone?: string
          nav_order?: unknown | null
          nav_hidden?: unknown | null
          gift_iban?: string | null
          gift_account_name?: string | null
          gift_bic?: string | null
          gift_purpose?: string | null
          gift_co_account_name?: string | null
          gift_co_bank_name?: string | null
          gift_co_account_type?: string | null
          gift_co_account_number?: string | null
          gift_co_document_type?: string | null
          gift_co_document_number?: string | null
          gift_co_phone?: string | null
          gift_co_email?: string | null
          gift_co_llave?: string | null
          gift_co_purpose?: string | null
          updated_at?: string
        }
      }
      agenda_entries: {
        Row: {
          id: string
          sort_order: number
          hour: string
          minute: string
          title: Record<string, string>
          place: Record<string, string>
          address: string | null
          note: Record<string, string>
          until_label: Record<string, string>
          maps_url: string | null
          hidden: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          sort_order?: number
          hour: string
          minute: string
          title?: Record<string, string>
          place?: Record<string, string>
          address?: string | null
          note?: Record<string, string>
          until_label?: Record<string, string>
          maps_url?: string | null
          hidden?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          sort_order?: number
          hour?: string
          minute?: string
          title?: Record<string, string>
          place?: Record<string, string>
          address?: string | null
          note?: Record<string, string>
          until_label?: Record<string, string>
          maps_url?: string | null
          hidden?: boolean
          updated_at?: string
        }
      }
      checklist_categories: {
        Row: {
          id: string
          slug: string
          name: string
          description: string
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          name: string
          description?: string
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          slug?: string
          name?: string
          description?: string
          sort_order?: number
          updated_at?: string
        }
      }
      checklist_items: {
        Row: {
          id: string
          category_id: string
          name: string
          description: string
          status: string
          pay_status: string
          pick_up_status: string
          ordered_status: string
          costs: number
          down_payment: number | null
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          category_id: string
          name: string
          description?: string
          status?: string
          pay_status?: string
          pick_up_status?: string
          ordered_status?: string
          costs?: number
          down_payment?: number | null
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          name?: string
          description?: string
          status?: string
          pay_status?: string
          pick_up_status?: string
          ordered_status?: string
          costs?: number
          down_payment?: number | null
          sort_order?: number
          updated_at?: string
        }
      }
      checklist_files: {
        Row: {
          id: string
          checklist_item_id: string | null
          storage_path: string
          file_name: string
          mime_type: string
          size_bytes: number
          created_at: string
        }
        Insert: {
          id?: string
          checklist_item_id?: string | null
          storage_path: string
          file_name: string
          mime_type?: string
          size_bytes?: number
          created_at?: string
        }
        Update: {
          checklist_item_id?: string | null
          storage_path?: string
          file_name?: string
          mime_type?: string
          size_bytes?: number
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
