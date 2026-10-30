import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * The single browser-side Supabase client.
 *
 * Env vars use the PUBLIC_ prefix because they are read inside Svelte
 * islands running in the browser. The service_role key NEVER lives here.
 */

const url = (import.meta.env as Record<string, string>).PUBLIC_SUPABASE_URL;
const anonKey = (import.meta.env as Record<string, string>).PUBLIC_SUPABASE_ANON_KEY;

/** Whether Supabase is configured (no env = local mock mode). */
export function isSupabaseConfigured(): boolean {
  return Boolean(url && anonKey);
}

let client: SupabaseClient | null = null;

/** Returns (and caches) the client; throws a clear error when env is missing. */
export function getSupabase(): SupabaseClient {
  if (!url || !anonKey) {
    throw new Error(
      'Supabase is not configured. Set PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY in your environment.'
    );
  }
  if (!client) {
    client = createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
  }
  return client;
}
