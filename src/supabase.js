import { createClient } from '@supabase/supabase-js'

// Supabase is optional: without env vars the demo runs fully on localStorage.
// Only the anon (publishable) key belongs in the client — never service_role.
const url = import.meta.env.VITE_SUPABASE_URL
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && anon)
export const supabase = supabaseConfigured ? createClient(url, anon) : null

// Is the Google provider switched on in Supabase Auth? Checked before
// redirecting so the button can fail friendly instead of landing the user
// on a raw error page. If the check itself fails, assume enabled and let
// the OAuth attempt surface any real error.
export async function googleAuthEnabled() {
  if (!supabaseConfigured) return false
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: anon } })
    if (!res.ok) return true
    const settings = await res.json()
    return settings?.external?.google === true
  } catch { return true }
}
