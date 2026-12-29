import { createClient } from '@supabase/supabase-js'

// Supabase is optional: without env vars the demo runs fully on localStorage.
// Only the anon (publishable) key belongs in the client — never service_role.
const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && anon)
export const supabase = supabaseConfigured ? createClient(url, anon) : null
