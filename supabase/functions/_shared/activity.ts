// Writes an entry to public.activity_logs using the service-role client.

import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

interface ActivityInput {
  userId?: string | null
  action: string
  entityType?: string | null
  entityId?: string | null
  details?: Record<string, unknown>
}

export async function logActivity(admin: SupabaseClient, input: ActivityInput): Promise<void> {
  let userName = 'System'
  if (input.userId) {
    try {
      const { data } = await admin
        .from('profiles')
        .select('full_name')
        .eq('id', input.userId)
        .maybeSingle()
      const name = typeof data?.full_name === 'string' ? data.full_name.trim() : ''
      if (name) userName = name
    } catch {
      // Fall back to "System" when the profile lookup fails.
    }
  }

  const { error } = await admin.from('activity_logs').insert({
    user_id: input.userId ?? null,
    user_name: userName,
    action: input.action,
    entity_type: input.entityType ?? null,
    entity_id: input.entityId ?? null,
    details: input.details ?? {},
  })
  if (error) console.error('activity log insert failed:', error.message)
}
