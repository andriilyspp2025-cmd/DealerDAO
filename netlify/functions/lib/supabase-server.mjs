import { createClient } from '@supabase/supabase-js';

/** These request-scoped clients only use Auth and PostgREST, never Realtime. */
export function createServerSupabaseClient(url, key, options = {}) {
  if (typeof globalThis.WebSocket === 'undefined') {
    globalThis.WebSocket = class HttpOnlyWebSocket {
      constructor() {
        throw new Error('Realtime connections are disabled in HTTP-only serverless functions');
      }
    };
  }
  return createClient(url, key, {
    ...options,
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, ...options.auth },
    realtime: { ...options.realtime, transport: globalThis.WebSocket },
  });
}
