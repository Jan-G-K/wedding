import { getEnabledMailRecipientEmails } from '@/lib/mail-recipients'

type ContactMailPayload = {
  fullName: string
  message: string
  replyTo: string
}

export type MailRecipientResult = {
  email: string
  ok: boolean
  id?: string
  error?: string
}

export type MailSendResult =
  | {
      ok: true
      to: string[]
      results: MailRecipientResult[]
      /** True when every recipient succeeded. */
      allOk: true
    }
  | {
      ok: false
      error: string
      to?: string[]
      results?: MailRecipientResult[]
      /** Present when some recipients succeeded and some failed. */
      partial?: true
    }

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

async function sendResendEmailToOne(input: {
  to: string
  subject: string
  text: string
  html: string
  replyTo?: string
}): Promise<MailRecipientResult> {
  const apiKey = getResendApiKey()
  if (!apiKey) {
    return { email: input.to, ok: false, error: 'missing_api_key' }
  }

  const body: Record<string, unknown> = {
    from: getContactFromEmail(),
    to: [input.to],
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
      console.error('Resend send failed', input.to, res.status, detail)
      let message = `resend_${res.status}`
      try {
        const parsed = JSON.parse(detail) as { message?: string }
        if (parsed.message) message = parsed.message
      } catch {
        if (detail) message = detail.slice(0, 300)
      }
      return { email: input.to, ok: false, error: message }
    }

    let id: string | undefined
    try {
      const parsed = JSON.parse(detail) as { id?: string }
      id = parsed.id
    } catch {
      // ignore
    }
    console.info('Resend send ok', { id, to: input.to })
    return { email: input.to, ok: true, id }
  } catch (err) {
    console.error('Resend send error', input.to, err)
    return {
      email: input.to,
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    }
  }
}

/** Send the same message once per recipient so one Resend rejection cannot block the others. */
async function sendResendEmail(input: {
  to: string[]
  subject: string
  text: string
  html: string
  replyTo?: string
}): Promise<MailSendResult> {
  if (!getResendApiKey()) {
    return { ok: false, error: 'missing_api_key', to: input.to }
  }
  if (!input.to.length) {
    return { ok: false, error: 'no_recipients' }
  }

  const results: MailRecipientResult[] = []
  for (const email of input.to) {
    results.push(
      await sendResendEmailToOne({
        to: email,
        subject: input.subject,
        text: input.text,
        html: input.html,
        replyTo: input.replyTo,
      }),
    )
  }

  const succeeded = results.filter((r) => r.ok)
  const failed = results.filter((r) => !r.ok)

  if (succeeded.length && !failed.length) {
    return { ok: true, allOk: true, to: succeeded.map((r) => r.email), results }
  }

  if (succeeded.length && failed.length) {
    const failSummary = failed
      .map((r) => `${r.email}: ${r.error || 'failed'}`)
      .join(' · ')
    return {
      ok: false,
      partial: true,
      error: failSummary,
      to: succeeded.map((r) => r.email),
      results,
    }
  }

  return {
    ok: false,
    error: failed[0]?.error || 'send_failed',
    to: input.to,
    results,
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
      <strong>Reply to:</strong> ${escapeHtml(payload.replyTo)}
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

type GuestbookMailPayload = {
  name: string
  message: string
  type: 'comment' | 'song_wish'
  spotifyUrl?: string | null
}

/** Best-effort notification when someone writes in the guestbook. */
export async function sendGuestbookNotification(
  payload: GuestbookMailPayload,
): Promise<MailSendResult> {
  const to = await getEnabledMailRecipientEmails()
  const kind = payload.type === 'song_wish' ? 'song wish' : 'guestbook entry'
  const subject = `Wedding guestbook: ${payload.name}`
  const spotifyLine = payload.spotifyUrl ? `Spotify: ${payload.spotifyUrl}` : null
  const text = [
    `New ${kind} on the wedding guestbook.`,
    ``,
    `Name: ${payload.name}`,
    `Type: ${kind}`,
    ...(spotifyLine ? [spotifyLine, ``] : [``]),
    `Message:`,
    payload.message,
    ``,
    `—`,
    `Pending approval in Admin → Gästebuch.`,
  ].join('\n')

  const html = `
    <p><strong>New ${escapeHtml(kind)} on the wedding guestbook.</strong></p>
    <p>
      <strong>Name:</strong> ${escapeHtml(payload.name)}<br />
      <strong>Type:</strong> ${escapeHtml(kind)}
      ${
        payload.spotifyUrl
          ? `<br /><strong>Spotify:</strong> <a href="${escapeHtml(payload.spotifyUrl)}">${escapeHtml(payload.spotifyUrl)}</a>`
          : ''
      }
    </p>
    <p><strong>Message:</strong></p>
    <p style="white-space:pre-wrap">${escapeHtml(payload.message)}</p>
    <p style="color:#666;font-size:12px">Pending approval in Admin → Gästebuch.</p>
  `

  return sendResendEmail({
    to,
    subject,
    text,
    html,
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
