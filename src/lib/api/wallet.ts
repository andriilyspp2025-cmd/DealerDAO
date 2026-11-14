import { getSupabase, isSupabaseConfigured } from '../supabase';
import { get } from 'svelte/store';
import { session } from '../../stores/authStore';
import type { CoinSide, CoinFlipResult, Wallet, Transaction } from '../../types/wallet';

export interface OnRampConfig {
  walletAddress: string;
  amount?: number;
  currency?: string;
  crypto?: string;
  network?: string;
  paymentMethod?: string;
  transactionId?: string;
}

export async function ensureUserWallet(userId: string): Promise<Wallet | null> {
  if (!isSupabaseConfigured() || !userId) return null;
  try {
    const { error: rpcError } = await getSupabase().rpc('ensure_user_wallet', { p_user_id: userId });
    if (rpcError) throw rpcError;
    const { data, error } = await getSupabase().from('wallets').select('*').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    const wallet = data as Wallet | null;
    if (wallet?.is_hd_derived === false && typeof window !== 'undefined') {
      try {
        const { data: auth } = await getSupabase().auth.getSession();
        if (!auth.session?.access_token || auth.session.user.id !== userId) return wallet;
        const response = await fetch('/.netlify/functions/provision-wallet', {
          method: 'POST', headers: { Authorization: `Bearer ${auth.session.access_token}` },
          signal: AbortSignal.timeout(8000),
        });
        if (response.ok) {
          const body = await response.json();
          if (body.status === 'ready' && body.wallet?.user_id === userId && body.wallet.is_hd_derived === true &&
              body.wallet.derivation_index === wallet.derivation_index &&
              /^0x[0-9a-fA-F]{40}$/.test(body.wallet.wallet_address) &&
              /^0x[0-9a-fA-F]{40}$/.test(body.wallet.loss_wallet_address)) return body.wallet as Wallet;
        }
      } catch { /* Static hosting or missing custody configuration keeps the existing row usable. */ }
    }
    return wallet;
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
    apiKey, mode: 'buy', defaultCrypto: 'usdt_polygon', defaultFiat: 'USD',
    defaultAmount: String(config.amount ?? 50),
    wallets: `usdt_polygon:${config.walletAddress},USDT:${config.walletAddress}`,
    partnerContext: config.transactionId || '', externalCustomerId: config.transactionId || '',
    colorBackground: '0b0f0e', colorPrimary: 'c5a059', themeName: 'dark',
  });
  return `https://buy.onramper.com?${params.toString()}`;
}

export function isSandboxMode(): boolean {
  return !import.meta.env.PUBLIC_ONRAMP_API_KEY || import.meta.env.PUBLIC_ONRAMP_API_KEY === '';
}

export function buildSandboxOnRampUrl(config: OnRampConfig): string {
  return `/onramp/sandbox?wallet=${config.walletAddress}&amount=${config.amount || 100}&currency=${config.currency || 'USD'}`;
}


export async function getCoinFlipCommitment(): Promise<string> {
  const userId = get(session)?.id;
  if (!userId) throw new Error('Sign in to play.');
  const { data, error } = await getSupabase().rpc('get_coin_flip_commitment', { p_user_id: userId });
  if (error) throw new Error(error.message);
  if (typeof data !== 'string' || !/^[a-f0-9]{64}$/.test(data)) throw new Error('Invalid server commitment.');
  return data;
}

export async function playCoinFlip(betAmount: number, choice: CoinSide, commitment?: string): Promise<CoinFlipResult> {
  const userId = get(session)?.id;
  if (!userId) throw new Error('Sign in to play.');
  if (!Number.isFinite(betAmount) || betAmount < 1 || Math.abs(betAmount * 100 - Math.round(betAmount * 100)) > 1e-7) {
    throw new Error('Enter a bet of at least 1 USDT with at most two decimal places.');
  }
  const { data, error } = await getSupabase().rpc('play_coin_flip', {
    p_user_id: userId, p_bet_amount: betAmount, p_choice: choice,
    p_expected_seed_hash: commitment ?? null,
  });
  if (error) throw new Error(error.message);
  if (!data || typeof data.won !== 'boolean' || !data.round_id) throw new Error('Invalid game result.');
  return data as CoinFlipResult;
}

/** Independently verify the committed seed and outcome in the browser. */
export async function verifyCoinFlip(result: CoinFlipResult, commitment: string): Promise<boolean> {
  const hash = async (text: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const seedHash = Array.from(await hash(result.server_seed), byte => byte.toString(16).padStart(2, '0')).join('');
  const outcome = (await hash(result.server_seed + ':outcome'))[0] % 2 === 0 ? 'heads' : 'tails';
  return seedHash === commitment && seedHash === result.server_seed_hash && outcome === result.outcome;
}


export async function verifyOnchainDeposit(txHash: string) {
  const { data } = await getSupabase().auth.getSession();
  if (!data.session) throw new Error('Sign in to verify a deposit.');
  const result = await fetch('/.netlify/functions/verify-onchain-deposit', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
    body: JSON.stringify({ txHash }), signal: AbortSignal.timeout(25000),
  });
  const body = await result.json();
  if (!result.ok) throw new Error(body.error || 'Deposit verification failed.');
  return body;
}

export function buildOfframpUrl(amount: number): string {
 const apiKey=import.meta.env.PUBLIC_ONRAMP_API_KEY;
 if(!apiKey)return '';
 return 'https://buy.onramper.com?'+new URLSearchParams({apiKey,mode:'sell',defaultCrypto:'usdt_polygon',defaultFiat:'USD',defaultAmount:String(amount),themeName:'dark',colorBackground:'0b0f0e',colorPrimary:'c5a059'});
}
