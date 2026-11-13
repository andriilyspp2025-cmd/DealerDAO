import { getSupabase, isSupabaseConfigured } from '../supabase';
import type { Wallet, Transaction } from '../../types/wallet';

export interface OnRampConfig {
  walletAddress: string;
  amount?: number;
  currency?: string;
  crypto?: string;
  network?: string;
  paymentMethod?: string;
}

export async function ensureUserWallet(userId: string): Promise<Wallet | null> {
  if (!isSupabaseConfigured() || !userId) return null;
  try {
    const { error: rpcError } = await getSupabase().rpc('ensure_user_wallet', { p_user_id: userId });
    if (rpcError) throw rpcError;
    const { data, error } = await getSupabase().from('wallets').select('*').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data as Wallet | null;
  } catch (err) {
    console.error('[wallet] ensureUserWallet failed:', err);
    throw err;
  }
}

export async function getUserWallet(userId: string): Promise<Wallet | null> {
  if (!isSupabaseConfigured() || !userId) return null;
  try {
    const { data, error } = await getSupabase().from('wallets').select('*').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data as Wallet | null;
  } catch (err) {
    console.error('[wallet] getUserWallet failed:', err);
    throw err;
  }
}

export async function getUserTransactions(userId: string, limit = 5): Promise<Transaction[]> {
  if (!isSupabaseConfigured() || !userId) return [];
  try {
    const { data, error } = await getSupabase().from('transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(limit);
    if (error) throw error;
    return data as Transaction[] || [];
  } catch (err) {
    console.error('[wallet] getUserTransactions failed:', err);
    throw err;
  }
}

export async function createDepositTransaction(opts: { walletId: string; fiatAmount: number; paymentMethod: string; provider: string }): Promise<Transaction | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await getSupabase().from('transactions').insert({
      wallet_id: opts.walletId,
      user_id: (await getSupabase().from('wallets').select('user_id').eq('id', opts.walletId).maybeSingle()).data?.user_id,
      type: 'deposit',
      provider: opts.provider as any,
      payment_method: opts.paymentMethod as any,
      fiat_amount: opts.fiatAmount,
      fiat_currency: 'USD',
      crypto_amount: opts.fiatAmount,
      crypto_currency: 'USDT',
      network: 'polygon',
      status: 'pending'
    }).select().maybeSingle();
    if (error) throw error;
    return data as Transaction | null;
  } catch (err) {
    console.error('[wallet] createDepositTransaction failed:', err);
    throw err;
  }
}

/** The production RPC returns a transaction UUID, not a transaction row. */
export async function createSandboxDeposit(opts: { userId: string; walletId: string; fiatAmount: number; cryptoAmount: number }): Promise<string> {
  if (!Number.isFinite(opts.fiatAmount) || opts.fiatAmount < 10 || opts.fiatAmount > 10000 ||
      !Number.isFinite(opts.cryptoAmount) || opts.cryptoAmount <= 0) {
    throw new Error('Invalid deposit amount');
  }
  const { data, error } = await getSupabase().rpc('create_sandbox_deposit', {
    p_user_id: opts.userId,
    p_wallet_id: opts.walletId,
    p_fiat_amount: opts.fiatAmount,
    p_crypto_amount: opts.cryptoAmount
  });
  if (error) throw error;
  if (typeof data !== 'string' || !data) throw new Error('Deposit returned no transaction ID');
  return data;
}

export function buildOnramperUrl(config: OnRampConfig): string {
  const apiKey = import.meta.env.PUBLIC_ONRAMP_API_KEY || '';
  if (!apiKey) return buildSandboxOnRampUrl(config);
  const params = new URLSearchParams({
    apiKey,
    walletAddress: config.walletAddress,
    defaultCryptoCurrency: config.crypto || 'USDT',
    network: config.network || 'polygon',
    fiatAmount: config.amount?.toString() || '',
    fiatCurrency: config.currency || 'USD'
  });
  return `https://buy.onramper.com?${params.toString()}`;
}

export function isSandboxMode(): boolean {
  return !import.meta.env.PUBLIC_ONRAMP_API_KEY || import.meta.env.PUBLIC_ONRAMP_API_KEY === '';
}

export function buildSandboxOnRampUrl(config: OnRampConfig): string {
  return `/onramp/sandbox?wallet=${config.walletAddress}&amount=${config.amount || 100}&currency=${config.currency || 'USD'}`;
}
