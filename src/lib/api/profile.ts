import { isSupabaseConfigured, getSupabase } from '../supabase';

/**
 * Profile / balance data layer.
 *
 * Balance, deposits and withdrawals are NOT implemented on the client —
 * these are server-side operations. This file only reads the profile
 * (best-effort) and leaves TODO stubs for server functions.
 */

export interface PlayerProfile {
  id: string;
  nickname: string;
  country: string;
  us_state: string | null;
  balance_usdt: number;
  tier: string;
}

export async function getProfile(userId: string): Promise<PlayerProfile | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await getSupabase().from('profiles').select('*').eq('id', userId).single();
    if (error || !data) return null;
    return data as PlayerProfile;
  } catch {
    return null;
  }
}

/**
 * TODO(server): the real player balance is read by a SERVER function
 * (Supabase Edge Function / API route) that checks auth and RLS policies.
 * Client code must not read/write the balance directly.
 */
export async function getBalance(_userId: string): Promise<number> {
  // Stub — returns 0. Move the real implementation to the server.
  return 0;
}

/**
 * TODO(server): creating a deposit/withdrawal — only via a server function.
 * Never call from the client. Amounts, payment method and AML checks are
 * handled on the server, not in the browser.
 */
export async function requestDeposit(_input: { amountUsdt: number; method: string }): Promise<void> {
  throw new Error('Deposits are handled server-side. Not implemented on the client.');
}
