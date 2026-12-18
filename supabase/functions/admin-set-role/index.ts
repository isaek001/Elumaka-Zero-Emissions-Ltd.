// =============================================================================
// Edge Function: admin-set-role
//
// Lets a signed-in administrator change another user's role.
// Body: { userId, role: 'customer' | 'admin' | 'collection_officer' }
// Returns: { updated: true, userId, role }
//
// Checks, in order:
//   1. the caller's Supabase JWT resolves to a real user;
//   2. the caller holds the 'admin' role in public.user_roles;
//   3. the requested role is valid;
//   4. an administrator cannot remove their own administrator access;
//   5. the target user exists.
// The role replacement + audit log then happen inside public.set_user_role(),
// which is executable only by the service role.
// =============================================================================

import { HttpError, json, messageOf, preflight } from '../_shared/http.ts'
import { getAuthedUser, serviceClient, userHasRole } from '../_shared/supabase.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ROLES = ['customer', 'admin', 'collection_officer'] as const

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

    const userId = typeof body?.userId === 'string' ? body.userId.trim() : ''
    const role = typeof body?.role === 'string' ? body.role.trim() : ''
    if (!UUID_RE.test(userId)) {
      return json({ error: 'Choose a valid user.' }, 400)
    }
    if (!(ROLES as readonly string[]).includes(role)) {
      return json({ error: 'Choose a valid role: customer, admin or collection officer.' }, 400)
    }

    const admin = serviceClient()

    // 1. Authenticate the caller.
    const caller = await getAuthedUser(req, admin)
    if (!caller) return json({ error: 'Please sign in to continue.' }, 401)

    // 2. Only administrators may change roles.
    if (!(await userHasRole(admin, caller.id, 'admin'))) {
      return json({ error: 'Administrator access is required.' }, 403)
    }

    // 3. An administrator cannot demote themselves by accident.
    if (caller.id === userId && role !== 'admin') {
      return json({ error: 'You cannot remove your own administrator access.' }, 400)
    }

    // 4. The target profile must exist.
    const { data: target, error: targetError } = await admin
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle()
    if (targetError) throw new Error(targetError.message)
    if (!target) return json({ error: 'User not found.' }, 404)

    // 5. Replace the role atomically (logs 'role_changed').
    const { data, error } = await admin.rpc('set_user_role', {
      p_user_id: userId,
      p_role: role,
      p_changed_by: caller.id,
    })
    if (error) {
      return json({ error: messageOf(error, 'Could not update this role.') }, 400)
    }
    if (data?.error) {
      return json({ error: String(data.error) }, 400)
    }

    return json({ updated: true, userId, role: data?.role ?? role })
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message }, error.status)
    }
    console.error('admin-set-role failed:', error)
    return json({ error: messageOf(error, 'Could not update this role.') }, 500)
  }
})
