// Service-role Supabase client and caller authentication helpers.

import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2'
import { env } from './http.ts'

/**
 * Server-side client using the service-role key. It bypasses RLS, so it must
 * only ever be used after the caller (JWT) or a webhook signature has been
 * verified.
 */
export function serviceClient(): SupabaseClient {
  const url = env('SUPABASE_URL')
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) {
    throw new Error('Supabase service credentials are not configured for this function.')
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

/** Resolve the signed-in user from the request's Bearer JWT. */
export async function getAuthedUser(
  req: Request,
  admin: SupabaseClient,
): Promise<User | null> {
  const header = req.headers.get('Authorization') ?? req.headers.get('authorization') ?? ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  const token = match?.[1]?.trim()
  if (!token) return null

  const { data, error } = await admin.auth.getUser(token)
  if (error || !data?.user) return null
  return data.user
}

/** True when the user holds the given role in public.user_roles. */
export async function userHasRole(
  admin: SupabaseClient,
  userId: string,
  role: string,
): Promise<boolean> {
  const { data, error } = await admin
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .eq('role', role)
    .maybeSingle()
  if (error) return false
  return Boolean(data)
}
