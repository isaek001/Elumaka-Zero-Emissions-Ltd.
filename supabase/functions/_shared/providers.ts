// Server-side payment provider calls (Paystack).
//
// Secrets are read from Edge Function environment variables only:
//   PAYSTACK_SECRET_KEY
//
// The browser never talks to these APIs and never sees the secret keys.

import { env, HttpError, readJson } from './http.ts'

export type ProviderId = 'paystack'

export interface ProviderInitInput {
  reference: string
  amountNaira: number
  customerEmail: string
  customerName: string
  callbackUrl: string
  description: string
  metadata?: Record<string, unknown>
}

export interface ProviderInitResult {
  authorizationUrl: string
  providerReference: string | null
}

export interface ProviderVerifyResult {
  state: 'paid' | 'failed' | 'pending'
  providerReference: string | null
  /** Amount in Nigerian Naira (major units), when reported by the provider. */
  amountNaira: number | null
  currency: string | null
  paidAt: string | null
  reason: string | null
}

const PAYSTACK_BASE = 'https://api.paystack.co'

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim()
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function normalizeTimestamp(value: unknown): string | null {
  if (!value) return null
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function isProvider(value: unknown): value is ProviderId {
  return value === 'paystack'
}

/** True when the server has the environment variables needed for a provider. */
export function providerConfigured(provider: ProviderId): boolean {
  if (provider === 'paystack') return Boolean(env('PAYSTACK_SECRET_KEY'))
  return false
}

// ---------------------------------------------------------------------------
// Paystack
// ---------------------------------------------------------------------------
function paystackSecret(): string {
  const secret = env('PAYSTACK_SECRET_KEY')
  if (!secret) throw new HttpError('Paystack is not configured on the server.', 500)
  return secret
}

export async function paystackInitialize(input: ProviderInitInput): Promise<ProviderInitResult> {
  const secret = paystackSecret()
  const response = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      email: input.customerEmail,
      // Paystack expects the amount in kobo (1 NGN = 100 kobo).
      amount: Math.round(input.amountNaira * 100),
      currency: 'NGN',
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata ?? {},
    }),
  })
  const payload = await readJson(response)
  const authorizationUrl = text(payload?.data?.authorization_url)
  if (!response.ok || payload?.status !== true || !authorizationUrl) {
    throw new HttpError(
      text(payload?.message) || 'Paystack could not start this payment. Please try again.',
      502,
    )
  }
  return {
    authorizationUrl,
    providerReference: text(payload?.data?.reference) || input.reference,
  }
}

export async function paystackVerify(reference: string): Promise<ProviderVerifyResult> {
  const secret = paystackSecret()
  const response = await fetch(
    `${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secret}`, Accept: 'application/json' },
    },
  )
  const payload = await readJson(response)

  if (!response.ok || payload?.status !== true || !payload?.data) {
    if (response.status === 400 || response.status === 404) {
      return {
        state: 'failed',
        providerReference: null,
        amountNaira: null,
        currency: null,
        paidAt: null,
        reason: text(payload?.message) || 'Transaction not found at Paystack.',
      }
    }
    throw new HttpError(
      text(payload?.message) || 'Could not reach Paystack to verify this payment.',
      502,
    )
  }

  const data = payload.data
  const status = text(data.status).toLowerCase()
  const kobo = numberOrNull(data.amount)
  const base = {
    providerReference: text(data.id) || text(data.reference) || null,
    amountNaira: kobo === null ? null : kobo / 100,
    currency: text(data.currency).toUpperCase() || null,
    paidAt: normalizeTimestamp(data.paid_at),
    reason: text(data.gateway_response) || null,
  }

  if (status === 'success') return { ...base, state: 'paid' }
  if (['failed', 'abandoned', 'reversed'].includes(status)) {
    return { ...base, state: 'failed', reason: base.reason || `Paystack reported "${status}".` }
  }
  return { ...base, state: 'pending' }
}
