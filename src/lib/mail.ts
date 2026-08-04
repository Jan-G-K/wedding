import { getEnabledMailRecipientEmails } from '@/lib/mail-recipients'

type ContactMailPayload = {
  fullName: string
  message: string
  replyTo: string
  language: string
}

export type MailSendResult =
  | { ok: true; id?: string; to: string[] }
  | { ok: false; error: string; to?: string[] }

function env(name: string) {
  const fromProcess =
    typeof process !== 'undefined' ? process.env?.[name] : undefined
  const fromMeta = (import.meta.env as Record<string, string | undefined>)[name]
  return String(fromProcess || fromMeta || '').trim()
}

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function getResendApiKey() {
  return env('RESEND_API_KEY')
}

export function getContactFromEmail() {
  return env('CONTACT_FROM_EMAIL') || 'Wedding site <onboarding@resend.dev>'
}

export function isContactMailConfigured() {
  return Boolean(getResendApiKey())
}

async function sendResendEmail(input: {
  to: string[]
  subject: string
  text: string
  html: string
  replyTo?: string
}): Promise<MailSendResult> {
  const apiKey = getResendApiKey()
  if (!apiKey) {
    return { ok: false, error: 'missing_api_key', to: input.to }
  }
  if (!input.to.length) {
    return { ok: false, error: 'no_recipients' }
  }

  const body: Record<string, unknown> = {
    from: getContactFromEmail(),
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  }
  if (input.replyTo && looksLikeEmail(input.replyTo)) {
    body.reply_to = input.replyTo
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
    const detail = await res.text().catch(() => '')
    if (!res.ok) {
      console.error('Resend send failed', res.status, detail)
      let message = `resend_${res.status}`
      try {
        const parsed = JSON.parse(detail) as { message?: string }
        if (parsed.message) message = parsed.message
      } catch {
        if (detail) message = detail.slice(0, 300)
      }
      return { ok: false, error: message, to: input.to }
    }

    let id: string | undefined
    try {
      const parsed = JSON.parse(detail) as { id?: string }
      id = parsed.id
    } catch {
      // ignore
    }
    console.info('Resend send ok', { id, to: input.to })
    return { ok: true, id, to: input.to }
  } catch (err) {
    console.error('Resend send error', err)
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
      to: input.to,
    }
  }
}

/** Best-effort notification email via Resend. */
export async function sendContactNotification(
  payload: ContactMailPayload,
): Promise<MailSendResult> {
  const to = await getEnabledMailRecipientEmails()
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

  return sendResendEmail({
    to,
    subject,
    text,
    html,
    replyTo: payload.replyTo,
  })
}

/** Admin-triggered test so Resend logs / errors are visible immediately. */
export async function sendMailTest(): Promise<MailSendResult> {
  const to = await getEnabledMailRecipientEmails()
  return sendResendEmail({
    to,
    subject: 'Wedding site — test email',
    text: [
      'This is a test email from the wedding admin Mail tab.',
      `Recipients: ${to.join(', ') || '(none)'}`,
      `From: ${getContactFromEmail()}`,
      `Time: ${new Date().toISOString()}`,
    ].join('\n'),
    html: `
      <p><strong>Test email from the wedding admin.</strong></p>
      <p>If you see this in Resend → Emails, sending works.</p>
      <p>Recipients: ${escapeHtml(to.join(', ') || '(none)')}</p>
      <p>From: ${escapeHtml(getContactFromEmail())}</p>
    `,
  })
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
