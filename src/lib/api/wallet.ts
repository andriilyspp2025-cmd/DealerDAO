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
    await getSupabase().rpc('ensure_user_wallet', { p_user_id: userId });
    const { data } = await getSupabase().from('wallets').select('*').eq('user_id', userId).maybeSingle();
    return data as Wallet | null;
  } catch (err) {
    console.error('[wallet] ensureUserWallet failed:', err);
    return null;
  }
}

export async function getUserWallet(userId: string): Promise<Wallet | null> {
  if (!isSupabaseConfigured() || !userId) return null;
  try {
    const { data } = await getSupabase().from('wallets').select('*').eq('user_id', userId).maybeSingle();
    return data as Wallet | null;
  } catch (err) {
    console.error('[wallet] getUserWallet failed:', err);
    return null;
  }
}

export async function getUserTransactions(userId: string, limit = 5): Promise<Transaction[]> {
  if (!isSupabaseConfigured() || !userId) return [];
  try {
    const { data } = await getSupabase().from('transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(limit);
    return data as Transaction[] || [];
  } catch (err) {
    console.error('[wallet] getUserTransactions failed:', err);
    return [];
  }
}

export async function createDepositTransaction(opts: { walletId: string; fiatAmount: number; paymentMethod: string; provider: string }): Promise<Transaction | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data } = await getSupabase().from('transactions').insert({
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
    return data as Transaction | null;
  } catch (err) {
    console.error('[wallet] createDepositTransaction failed:', err);
    return null;
  }
}

export async function createSandboxDeposit(opts: { walletId: string; fiatAmount: number; cryptoAmount: number }): Promise<Transaction | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const wallet = await getUserWallet((await getSupabase().from('wallets').select('user_id').eq('id', opts.walletId).maybeSingle()).data?.user_id || '');
    if (!wallet) return null;
    const { data, error } = await getSupabase().rpc('create_sandbox_deposit', {
      p_user_id: wallet.user_id,
      p_wallet_id: opts.walletId,
      p_fiat_amount: opts.fiatAmount,
      p_crypto_amount: opts.cryptoAmount
    });
    if (error) throw error;
    return data as Transaction | null;
  } catch (err) {
    console.error('[wallet] createSandboxDeposit failed:', err);
    return null;
  }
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
