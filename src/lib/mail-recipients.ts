import { createServerSupabase } from '@/lib/supabase-server'
import { site } from '@/lib/site'

export type MailRecipient = {
  id: string
  email: string
  label: string | null
  enabled: boolean
  created_at: string
}

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase()
}

function envFallbackRecipients() {
  const raw = String(import.meta.env.CONTACT_NOTIFY_TO || site.contactEmail).trim()
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => looksLikeEmail(part))
}

export async function listMailRecipients(): Promise<MailRecipient[]> {
  const supabase = createServerSupabase()
  if (!supabase) return []

  const { data, error } = await supabase
    .from('contact_mail_recipients')
    .select('id, email, label, enabled, created_at')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('listMailRecipients', error.message)
    return []
  }

  return (data || []) as MailRecipient[]
}

/** Enabled recipients for outbound mail. Falls back to env / site email if table empty. */
export async function getEnabledMailRecipientEmails(): Promise<string[]> {
  const supabase = createServerSupabase()
  if (!supabase) return envFallbackRecipients()

  const { data, error } = await supabase
    .from('contact_mail_recipients')
    .select('email')
    .eq('enabled', true)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('getEnabledMailRecipientEmails', error.message)
    return envFallbackRecipients()
  }

  const emails = (data || []).map((row) => row.email).filter(Boolean)
  return emails.length ? emails : envFallbackRecipients()
}

export async function addMailRecipient(input: {
  email: string
  label?: string | null
}): Promise<{ ok: true; recipient: MailRecipient } | { ok: false; error: string }> {
  const supabase = createServerSupabase()
  if (!supabase) return { ok: false, error: 'unavailable' }

  const email = normalizeEmail(input.email)
  if (!looksLikeEmail(email)) return { ok: false, error: 'invalid_email' }

  const label = String(input.label || '').trim() || null

  const { data, error } = await supabase
    .from('contact_mail_recipients')
    .insert({ email, label, enabled: true })
    .select('id, email, label, enabled, created_at')
    .single()

  if (error) {
    if (error.code === '23505') return { ok: false, error: 'duplicate' }
    return { ok: false, error: error.message }
  }

  return { ok: true, recipient: data as MailRecipient }
}

export async function setMailRecipientEnabled(
  id: string,
  enabled: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = createServerSupabase()
  if (!supabase) return { ok: false, error: 'unavailable' }
  if (!id) return { ok: false, error: 'missing_id' }

  const { error } = await supabase
    .from('contact_mail_recipients')
    .update({ enabled })
    .eq('id', id)

  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function deleteMailRecipient(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = createServerSupabase()
  if (!supabase) return { ok: false, error: 'unavailable' }
  if (!id) return { ok: false, error: 'missing_id' }

  const { error } = await supabase.from('contact_mail_recipients').delete().eq('id', id)
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}
