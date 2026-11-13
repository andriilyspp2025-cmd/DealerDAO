import { writable } from 'svelte/store';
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

const STORAGE_KEY = 'dealerdao_player_session';

// Session store - a proper Svelte writable store
const sessionInitial: PlayerSession | null = typeof window !== 'undefined'
  ? (() => {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      } catch {
        return null;
      }
    })()
  : null;

const sessionStore = writable<PlayerSession | null>(sessionInitial);

function persist(session: PlayerSession | null) {
  if (typeof window !== 'undefined') {
    if (session) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  sessionStore.set(session);
}

// Wallet data stores - all proper Svelte writable stores
const walletStore = writable<Wallet | null>(null);
const transactionsStore = writable<Transaction[]>([]);
const balanceStore = writable<number>(0);

// Update balance when wallet changes
let walletUnsubscribe: () => void;
if (typeof window !== 'undefined') {
  walletUnsubscribe = walletStore.subscribe((wallet) => {
    balanceStore.set(wallet?.balance_usdt || 0);
  });
} else {
  walletUnsubscribe = () => {};
}

// Export individual stores as named exports
export const session = sessionStore;
export const wallet = walletStore;
export const transactions = transactionsStore;
export const balance = balanceStore;

// Export authStore object with methods (not a store itself)
export const authStore = {
  setSession: (session: PlayerSession | null) => {
    persist(session);
  },
  setWalletData: (wallet: Wallet | null) => {
    walletStore.set(wallet);
  },
  setTransactions: (transactions: Transaction[]) => {
    transactionsStore.set(transactions);
  },
  logout: () => {
    persist(null);
    walletStore.set(null);
    transactionsStore.set([]);
  },
  addEmail: (email: string) => {
    sessionStore.update((current) => {
      if (!current) return null;
      const updated = { ...current, email, feeWaiverEligible: true };
      persist(updated);
      return updated;
    });
  },
  activate2FA: () => {
    sessionStore.update((current) => {
      if (!current) return null;
      const updated: PlayerSession = { ...current, is2fa: true };
      persist(updated);
      return updated;
    });
  },
  completeKyc: () => {
    sessionStore.update((current) => {
      if (!current) return null;
      const updated: PlayerSession = { ...current, kyc: 'pending' };
      persist(updated);
      return updated;
    });
  }
};

// Re-export type
export type { PlayerSession };
