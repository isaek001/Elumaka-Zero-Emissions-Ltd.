import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
const forceLocal = String(import.meta.env.VITE_FORCE_LOCAL_BACKEND ?? '').toLowerCase() === 'true'

/**
 * The production backend is Supabase. When project credentials are absent the
 * application runs against a fully-featured local backend so the complete
 * workflow (catalogue → checkout → payment → approval → batch → collection)
 * can be exercised during development. The local backend is never used when
 * Supabase credentials are supplied.
 */
export const isSupabaseConfigured = Boolean(url && anonKey) && !forceLocal
export const BACKEND_MODE = isSupabaseConfigured ? 'supabase' : 'local'

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
      global: { headers: { 'x-application-name': 'elumaka-storefront' } },
    })
  : null

export const SITE_URL =
  import.meta.env.VITE_SITE_URL?.replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173')

/** Extract a readable message from a Supabase / fetch / generic error. */
export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback
  if (typeof error === 'string') return error
  const message = error.message || error.error_description || error.details || error.hint
  if (!message) return fallback
  if (/duplicate key/i.test(message)) return 'That record already exists.'
  if (/row-level security/i.test(message)) return 'You do not have permission to perform this action.'
  if (/Failed to fetch|NetworkError/i.test(message))
    return 'Unable to reach the server. Check your connection and try again.'
  return message
}
