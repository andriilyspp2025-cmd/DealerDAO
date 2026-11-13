import { writable, derived, get } from 'svelte/store';
import type { Wallet, Transaction } from '../types/wallet';

export interface PlayerSession {
  id: string;
  nickname: string;
  country: string;
  usState?: string;
  email: string | null;
  wallet: string;
  tier: 'tier_0' | 'tier_1' | 'tier_2';
  tierLabel: string;
  dailyLimit: number;
  dailyUsed: number;
  is2fa: boolean;
  kyc: 'none' | 'pending' | 'verified_tier_2';
  feeWaiverEligible: boolean;
}

const sessionStore = writable<PlayerSession | null>(null);
const walletStore = writable<Wallet | null>(null);
const transactionsStore = writable<Transaction[]>([]);
const balanceStore = derived(walletStore, ($w) => Number($w?.balance_usdt ?? 0));

// Export individual stores
export const session = sessionStore;
export const wallet = walletStore;
export const transactions = transactionsStore;
export const balance = balanceStore;

// Export authStore object with methods
export const authStore = {
  subscribe: sessionStore.subscribe,
  setSession: (session: PlayerSession | null) => {
    sessionStore.update((current) => {
      if (current?.id !== session?.id) {
        walletStore.set(null);
        transactionsStore.set([]);
      }
      const loadedWallet = get(walletStore);
      return session && loadedWallet?.user_id === session.id
        ? { ...session, wallet: loadedWallet.wallet_address } : session;
    });
  },
  setWalletData: (wallet: Wallet | null) => {
    walletStore.set(wallet);
    if (wallet?.wallet_address) {
      sessionStore.update(current => current?.id === wallet.user_id
        ? { ...current, wallet: wallet.wallet_address } : current);
    }
  },
  setTransactions: (transactions: Transaction[]) => {
    transactionsStore.set(transactions);
  },
  logout: () => {
    sessionStore.set(null);
    walletStore.set(null);
    transactionsStore.set([]);
  },
  addEmail: (email: string) => {
    sessionStore.update((current) => {
      if (!current) return null;
      const updated = { ...current, email, feeWaiverEligible: true };
      return updated;
    });
  },
  activate2FA: () => {
    sessionStore.update((current) => {
      if (!current) return null;
      const updated: PlayerSession = { ...current, is2fa: true };
      return updated;
    });
  },
  completeKyc: () => {
    sessionStore.update((current) => {
      if (!current) return null;
      const updated: PlayerSession = { ...current, kyc: 'pending' };
      return updated;
    });
  }
};
