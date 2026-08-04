import { getEnabledMailRecipientEmails } from '@/lib/mail-recipients'

type ContactMailPayload = {
  fullName: string
  message: string
  replyTo: string
  language: string
}

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function isContactMailConfigured() {
  return Boolean(String(import.meta.env.RESEND_API_KEY || '').trim())
}

/** Best-effort notification email via Resend. Returns false if skipped or failed. */
export async function sendContactNotification(payload: ContactMailPayload): Promise<boolean> {
  const apiKey = String(import.meta.env.RESEND_API_KEY || '').trim()
  if (!apiKey) return false

  const to = await getEnabledMailRecipientEmails()
  if (!to.length) return false

  const from =
    String(import.meta.env.CONTACT_FROM_EMAIL || '').trim() ||
    'Wedding site <onboarding@resend.dev>'

  const subject = `Wedding contact: ${payload.fullName}`
  const text = [
    `New message from the wedding contact form.`,
    ``,
    `Name: ${payload.fullName}`,
    `Reply to: ${payload.replyTo}`,
    `Language: ${payload.language}`,
    ``,
    `Message:`,
    payload.message,
    ``,
    `—`,
    `Also saved in Admin → Anfragen.`,
  ].join('\n')

  const html = `
    <p><strong>New message from the wedding contact form.</strong></p>
    <p>
      <strong>Name:</strong> ${escapeHtml(payload.fullName)}<br />
      <strong>Reply to:</strong> ${escapeHtml(payload.replyTo)}<br />
      <strong>Language:</strong> ${escapeHtml(payload.language)}
    </p>
    <p><strong>Message:</strong></p>
    <p style="white-space:pre-wrap">${escapeHtml(payload.message)}</p>
    <p style="color:#666;font-size:12px">Also saved in Admin → Anfragen.</p>
  `

  const body: Record<string, unknown> = {
    from,
    to,
    subject,
    text,
    html,
  }

  if (looksLikeEmail(payload.replyTo)) {
    body.reply_to = payload.replyTo
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      console.error('Contact mail failed', res.status, detail)
      return false
    }
    return true
  } catch (err) {
    console.error('Contact mail error', err)
    return false
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
