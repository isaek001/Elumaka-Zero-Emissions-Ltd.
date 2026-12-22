// =============================================================================
// Edge Function: contact-message
//
// Public contact / support form handler.
// Body: { name, email, phone, subject, message, kind? }
// Returns: { received: true, emailed: true, provider: 'resend' }
//
// 1. Validates the submission on the server.
// 2. Applies lightweight in-memory + database rate limiting.
// 3. Stores the message in public.service_requests for the admin record.
// 4. Emails the message to the company inbox using Brevo.
//
// Required secret: BREVO_API_KEY
// Optional secrets:
//   CONTACT_EMAIL      (defaults to elumakazeltd@gmail.com)
//   BREVO_SENDER_EMAIL (defaults to elumakazeltd@gmail.com; verify it in Brevo)
//   BREVO_SENDER_NAME  (defaults to Elumaka Website)
//
// Deploy with --no-verify-jwt because visitors submit this form anonymously.
// =============================================================================

import { env, HttpError, json, messageOf, preflight, readJson } from '../_shared/http.ts'
import { serviceClient } from '../_shared/supabase.ts'

const DEFAULT_CONTACT_EMAIL = 'elumakazeltd@gmail.com'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^(?:\+?234|0)[789][01]\d{8}$/
const WINDOW_MS = 60_000

const hits = new Map<string, { count: number; resetAt: number }>()

function text(value: unknown, max = 200): string {
  return (typeof value === 'string' ? value : '').trim().slice(0, max)
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function limit(key: string, max: number, windowMs = WINDOW_MS): boolean {
  const now = Date.now()
  if (hits.size > 500) {
    for (const [entryKey, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(entryKey)
    }
  }
  const current = hits.get(key)
  if (!current || current.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (current.count >= max) return false
  current.count += 1
  return true
}

interface ContactInput {
  name: string
  email: string
  phone: string
  subject: string
  message: string
  kind: 'contact' | 'service'
}

function validate(body: Record<string, unknown>): ContactInput {
  const name = text(body.name, 200)
  const email = text(body.email, 200).toLowerCase()
  const phone = text(body.phone, 40)
  const subject = text(body.subject, 200) || 'Website enquiry'
  const message = text(body.message, 2000)
  const kind = body.kind === 'service' ? 'service' : 'contact'

  if (name.length < 2) throw new HttpError('Enter your full name.', 400)
  if (!EMAIL_RE.test(email)) throw new HttpError('Enter a valid email address.', 400)
  if (!PHONE_RE.test(phone.replace(/[\s-]/g, ''))) {
    throw new HttpError('Enter a valid Nigerian phone number.', 400)
  }
  if (subject.length < 3) throw new HttpError('Add a short subject.', 400)
  if (message.length < 20) throw new HttpError('Tell us a little more (at least 20 characters).', 400)

  return { name, email, phone, subject, message, kind }
}

function plainEmail(input: ContactInput): string {
  return [
    'New message from the Elumaka Zero Emissions website',
    '',
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone}`,
    `Subject: ${input.subject}`,
    `Source: ${input.kind}`,
    '',
    input.message,
  ].join('\n')
}

function htmlEmail(input: ContactInput): string {
  const rows: Array<[string, string]> = [
    ['Name', input.name],
    ['Email', input.email],
    ['Phone', input.phone],
    ['Subject', input.subject],
    ['Source', input.kind],
  ]
  return `
    <div style="font-family:Arial,sans-serif;color:#12261c;line-height:1.6">
      <h2 style="margin:0 0 16px;font-size:20px">New website message</h2>
      <table style="border-collapse:collapse;margin-bottom:18px">
        ${rows
          .map(
            ([label, value]) =>
              `<tr><td style="padding:4px 14px 4px 0;color:#5d6b63">${escapeHtml(label)}</td><td style="padding:4px 0;font-weight:600">${escapeHtml(value)}</td></tr>`,
          )
          .join('')}
      </table>
      <div style="padding:14px 16px;background:#f2f7f4;border-radius:8px;white-space:pre-wrap">${escapeHtml(input.message)}</div>
    </div>
  `.trim()
}

async function sendWithBrevo(input: ContactInput, to: string, key: string): Promise<void> {
  const senderEmail = env('BREVO_SENDER_EMAIL') || DEFAULT_CONTACT_EMAIL
  const senderName = env('BREVO_SENDER_NAME') || 'Elumaka Website'
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': key,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: senderName },
      to: [{ email: to, name: 'Elumaka Zero Emissions Ltd.' }],
      replyTo: { email: input.email, name: input.name },
      subject: `Website message: ${input.subject}`,
      textContent: plainEmail(input),
      htmlContent: htmlEmail(input),
    }),
    signal: AbortSignal.timeout(15_000),
  })
  const payload = await readJson(response)
  if (!response.ok || !payload?.messageId) {
    throw new HttpError(text(payload?.message) || 'Brevo rejected the message.', 502)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  try {
    let body: any
    try {
      body = JSON.parse(await req.text())
    } catch {
      return json({ error: 'Invalid request body.' }, 400)
    }
    if (!body || typeof body !== 'object') {
      return json({ error: 'Invalid request body.' }, 400)
    }

    const input = validate(body)

    // Lightweight burst protection: per visitor IP and per email address.
    const forwarded = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
    if (!limit(`ip:${forwarded || 'unknown'}`, 10, 10 * 60_000)) {
      return json({ error: 'Too many messages. Please try again later.' }, 429)
    }
    if (!limit(`email:${input.email}`, 3)) {
      return json({ error: 'Please wait a moment before sending another message.' }, 429)
    }

    const admin = serviceClient()

    // Persistent duplicate guard (survives cold starts).
    const since = new Date(Date.now() - 15_000).toISOString()
    const { data: recent } = await admin
      .from('service_requests')
      .select('id')
      .eq('email', input.email)
      .gte('created_at', since)
      .limit(1)
    if (recent?.length) {
      return json({ error: 'Please wait a moment before sending another message.' }, 429)
    }

    const key = env('BREVO_API_KEY')
    if (!key) {
      console.error('BREVO_API_KEY is not configured; message could not be emailed.')
      return json(
        {
          error:
            'Email delivery is not set up yet. Please call 09131718924 and we will help right away.',
        },
        503,
      )
    }

    const to = env('CONTACT_EMAIL') || DEFAULT_CONTACT_EMAIL
    try {
      await sendWithBrevo(input, to, key)
    } catch (error) {
      // Log the provider detail for operators, but never show raw API errors to visitors.
      console.error('Brevo delivery failed:', messageOf(error))
      return json(
        {
          error: 'We could not send your message right now. Please try again or call 09131718924.',
        },
        502,
      )
    }

    // Store the message only after email delivery succeeds so the duplicate
    // guard does not block a visitor from retrying after a provider outage.
    const { error: insertError } = await admin.from('service_requests').insert({
      name: input.name,
      email: input.email,
      phone: input.phone,
      subject: input.subject,
      message: input.message,
      kind: input.kind,
    })
    if (insertError) {
      console.error('service_requests insert failed:', insertError.message)
    }

    return json({ received: true, emailed: true, provider: 'brevo' })
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status)
    }
    console.error('contact-message failed:', error)
    return json(
      { error: messageOf(error, 'Your message could not be sent. Please try again.') },
      500,
    )
  }
})
