import { getSupabase, isSupabaseConfigured } from '../supabase';
import type { Wallet, Transaction, PaymentMethod } from '../../types/wallet';

// Wallet Operations
export async function ensureUserWallet(userId: string): Promise<Wallet | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await getSupabase().rpc('ensure_user_wallet', { p_user_id: userId });
    if (error || !data || data.length === 0) return null;
    return getWalletById(data[0].id as string);
  } catch (err) { console.error('[wallet] ensureUserWallet failed:', err); return null; }
}

export async function getWalletById(walletId: string): Promise<Wallet | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await getSupabase().from('wallets').select('*').eq('id', walletId).single();
    return error || !data ? null : data as Wallet;
  } catch (err) { return null; }
}

export async function getUserWallet(userId: string): Promise<Wallet | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await getSupabase().from('wallets').select('*').eq('user_id', userId).single();
    return error || !data ? null : data as Wallet;
  } catch (err) { return null; }
}

export function subscribeToWalletBalance(userId: string, callback: (wallet: Wallet | null) => void): { unsubscribe: () => void } {
  if (!isSupabaseConfigured()) return { unsubscribe: () => {} };
  const supabase = getSupabase();
  const subscription = supabase.channel(`wallet_balance_${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'wallets', filter: `user_id=eq.${userId}` }, (payload) => callback(payload.new as Wallet))
    .subscribe((status) => { if (status === 'SUBSCRIBED') getUserWallet(userId).then(callback); });
  return { unsubscribe: () => supabase.removeChannel(subscription) };
}

// Transaction Operations
export async function createDepositTransaction(userId: string, walletId: string, fiatAmount: number, paymentMethod: PaymentMethod, provider: 'onramper' | 'wert' | 'transak' | 'sandbox_faucet' = 'sandbox_faucet'): Promise<Transaction | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await getSupabase().from('transactions').insert({
      user_id: userId, wallet_id: walletId, type: 'deposit' as const, provider,
      payment_method: paymentMethod, fiat_amount: fiatAmount, fiat_currency: 'USD' as const,
      crypto_amount: fiatAmount, crypto_currency: 'USDT' as const, network: 'polygon', status: 'pending' as const
    }).select().single();
    return error || !data ? null : data as Transaction;
  } catch (err) { return null; }
}

export async function createSandboxDeposit(userId: string, walletId: string, amount: number): Promise<Transaction | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await getSupabase().rpc('create_sandbox_deposit', { p_user_id: userId, p_wallet_id: walletId, p_fiat_amount: amount, p_crypto_amount: amount });
    if (error || !data) return null;
    return getTransactionById(data as string);
  } catch (err) { return null; }
}

export async function getTransactionById(transactionId: string): Promise<Transaction | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const { data, error } = await getSupabase().from('transactions').select('*').eq('id', transactionId).single();
    return error || !data ? null : data as Transaction;
  } catch (err) { return null; }
}

export async function getUserTransactions(userId: string, limit: number = 10): Promise<Transaction[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await getSupabase().from('transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(limit);
    return error || !data ? [] : data as Transaction[];
  } catch (err) { return []; }
}

export function subscribeToTransactions(userId: string, callback: (transactions: Transaction[]) => void): { unsubscribe: () => void } {
  if (!isSupabaseConfigured()) return { unsubscribe: () => {} };
  const supabase = getSupabase();
  const subscription = supabase.channel(`transactions_${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${userId}` }, () => getUserTransactions(userId).then(callback))
    .subscribe((status) => { if (status === 'SUBSCRIBED') getUserTransactions(userId).then(callback); });
  return { unsubscribe: () => supabase.removeChannel(subscription) };
}

// URL Builders
interface OnRampConfig {
  walletAddress: string;
  amount?: number;
  currency?: string;
  crypto?: string;
  network?: string;
  customerId?: string;
  paymentMethod?: string;
}

export function buildOnramperUrl(config: OnRampConfig): string {
  const apiKey = import.meta.env.PUBLIC_ONRAMP_API_KEY || '';
  if (!apiKey) return buildSandboxOnRampUrl(config);
  const params = new URLSearchParams({ apiKey, defaultCrypto: config.crypto || 'USDT', defaultNetwork: config.network || 'polygon', amount: config.amount?.toString() || '', fiat: config.currency || 'USD', walletAddress: config.walletAddress, customerId: config.customerId || '', paymentMethod: config.paymentMethod || '' });
  return `https://widget.onramper.com?${params.toString()}`;
}

export function isSandboxMode(): boolean {
  return !import.meta.env.PUBLIC_ONRAMP_API_KEY || import.meta.env.PUBLIC_ONRAMP_API_KEY === '';
}

export function buildSandboxOnRampUrl(config: OnRampConfig): string {
  const params = new URLSearchParams({ walletAddress: config.walletAddress, amount: config.amount?.toString() || '100', currency: config.currency || 'USD', mode: 'sandbox', provider: 'sandbox_faucet' });
  return `/onramp/sandbox?${params.toString()}`;
}
