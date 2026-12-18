import { isSupabaseConfigured } from '../lib/supabase'
import { localBackend } from './localBackend'
import { supabaseBackend } from './supabaseBackend'

/**
 * Single entry point for all data access. Both backends implement the same
 * contract; the Supabase implementation is used whenever credentials exist.
 */
export const api = isSupabaseConfigured ? supabaseBackend : localBackend
export const BACKEND_MODE = api.mode
export const IS_LOCAL = api.mode === 'local'
