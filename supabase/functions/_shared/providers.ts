// Server-side payment provider calls (Paystack and Monnify).
//
// Secrets are read from Edge Function environment variables only:
//   PAYSTACK_SECRET_KEY
//   MONNIFY_API_KEY, MONNIFY_SECRET_KEY, MONNIFY_CONTRACT_CODE
//   MONNIFY_BASE_URL  (optional; defaults to https://api.monnify.com,
//                      use https://sandbox.monnify.com for sandbox testing)
//
// The browser never talks to these APIs and never sees the secret keys.

import { env, HttpError, readJson } from './http.ts'

export type ProviderId = 'paystack' | 'monnify'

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
  return value === 'paystack' || value === 'monnify'
}

/** True when the server has the environment variables needed for a provider. */
export function providerConfigured(provider: ProviderId): boolean {
  if (provider === 'paystack') return Boolean(env('PAYSTACK_SECRET_KEY'))
  return Boolean(env('MONNIFY_API_KEY') && env('MONNIFY_SECRET_KEY') && env('MONNIFY_CONTRACT_CODE'))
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

// ---------------------------------------------------------------------------
// Monnify
// ---------------------------------------------------------------------------
interface MonnifyCredentials {
  base: string
  apiKey: string
  secretKey: string
  contractCode: string
}

function monnifyCredentials(): MonnifyCredentials {
  const apiKey = env('MONNIFY_API_KEY')
  const secretKey = env('MONNIFY_SECRET_KEY')
  const contractCode = env('MONNIFY_CONTRACT_CODE')
  if (!apiKey || !secretKey || !contractCode) {
    throw new HttpError('Monnify is not configured on the server.', 500)
  }
  const base = (env('MONNIFY_BASE_URL') || 'https://api.monnify.com').replace(/\/+$/, '')
  return { base, apiKey, secretKey, contractCode }
}

async function monnifyAccessToken(creds: MonnifyCredentials): Promise<string> {
  const response = await fetch(`${creds.base}/api/v1/auth/login`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${creds.apiKey}:${creds.secretKey}`)}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  })
  const payload = await readJson(response)
  const token = text(payload?.responseBody?.accessToken)
  if (!response.ok || payload?.requestSuccessful !== true || !token) {
    throw new HttpError(
      text(payload?.responseMessage) || 'Monnify authentication failed. Check the server credentials.',
      502,
    )
  }
  return token
}

export async function monnifyInitialize(input: ProviderInitInput): Promise<ProviderInitResult> {
  const creds = monnifyCredentials()
  const token = await monnifyAccessToken(creds)

  const response = await fetch(`${creds.base}/api/v2/merchant/transactions/init-transaction`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      amount: Number(input.amountNaira.toFixed(2)),
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      paymentReference: input.reference,
      paymentDescription: input.description,
      currencyCode: 'NGN',
      contractCode: creds.contractCode,
      redirectUrl: input.callbackUrl,
      paymentMethods: ['CARD', 'ACCOUNT_TRANSFER', 'USSD'],
      metaData: input.metadata ?? {},
    }),
  })
  const payload = await readJson(response)
  const body = payload?.responseBody
  const checkoutUrl = text(body?.checkoutUrl)
  if (!response.ok || payload?.requestSuccessful !== true || !checkoutUrl) {
    throw new HttpError(
      text(payload?.responseMessage) || 'Monnify could not start this payment. Please try again.',
      502,
    )
  }
  return {
    authorizationUrl: checkoutUrl,
    providerReference: text(body?.transactionReference) || null,
  }
}

function pickMonnifyRecord(payload: any, reference: string, providerReference: string | null): any {
  if (!payload?.requestSuccessful || payload?.responseBody == null) return null
  let body = payload.responseBody
  if (!Array.isArray(body) && Array.isArray(body?.content)) body = body.content
  if (Array.isArray(body)) {
    return (
      body.find(
        (row: any) =>
          (providerReference && text(row?.transactionReference) === providerReference) ||
          text(row?.paymentReference) === reference,
      ) ??
      body[0] ??
      null
    )
  }
  if (typeof body === 'object') return body
  return null
}

/**
 * Confirms a Monnify transaction with the Monnify API. Monnify returns the
 * transaction either by its transaction reference or by the payment reference
 * we supplied at initialization, so the lookup tries the documented endpoints
 * in order and uses the first record that comes back.
 */
export async function monnifyVerify(
  reference: string,
  providerReference: string | null,
): Promise<ProviderVerifyResult> {
  const creds = monnifyCredentials()
  const token = await monnifyAccessToken(creds)
  const identifiers = [providerReference, reference].filter(
    (value, index, list): value is string => Boolean(value) && list.indexOf(value) === index,
  )

  const candidates: string[] = []
  for (const identifier of identifiers) {
    const encoded = encodeURIComponent(identifier)
    candidates.push(`${creds.base}/api/v2/transactions/${encoded}`)
    candidates.push(`${creds.base}/api/v1/transactions/${encoded}`)
  }
  candidates.push(`${creds.base}/api/v2/transactions/payment-reference/${encodeURIComponent(reference)}`)

  let record: any = null
  let lastError: string | null = null
  for (const url of candidates) {
    let response: Response
    try {
      response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      })
    } catch {
      continue
    }
    const payload = await readJson(response)
    if (payload?.responseMessage) lastError = text(payload.responseMessage)
    if (response.ok) {
      record = pickMonnifyRecord(payload, reference, providerReference)
      if (record) break
    }
  }

  // No transaction exists yet at Monnify (the customer has not completed
  // checkout) – treat it as still pending rather than failed.
  if (!record) {
    return {
      state: 'pending',
      providerReference: providerReference,
      amountNaira: null,
      currency: null,
      paidAt: null,
      reason: lastError,
    }
  }

  const status = text(record.paymentStatus ?? record.status).toUpperCase()
  const amountNaira = numberOrNull(
    record.amountPaid ?? record.totalPayable ?? record.settlementAmount ?? record.amount,
  )
  const currency = text(record.currencyCode ?? record.currency).toUpperCase() || 'NGN'
  const base = {
    providerReference: text(record.transactionReference) || providerReference,
    amountNaira,
    currency,
    paidAt: normalizeTimestamp(record.paidOn ?? record.completedAt ?? record.createdAt),
    reason: text(record.paymentStatusDescription) || text(record.status) || null,
  }

  if (['PAID', 'SUCCESS', 'SUCCESSFUL', 'COMPLETED'].includes(status)) {
    return { ...base, state: 'paid' }
  }
  if (['FAILED', 'EXPIRED', 'CANCELLED', 'REVERSED', 'REJECTED'].includes(status)) {
    return { ...base, state: 'failed', reason: base.reason || `Monnify reported "${status}".` }
  }
  return { ...base, state: 'pending' }
}
