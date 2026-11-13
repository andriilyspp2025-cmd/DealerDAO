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

function createAuthStore() {
  const initial: PlayerSession | null = typeof window !== 'undefined'
    ? (() => {
        try {
          return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        } catch {
          return null;
        }
      })()
    : null;

  const sessionStore = writable<PlayerSession | null>(initial);
  const walletStore = writable<Wallet | null>(null);
  const transactionsStore = writable<Transaction[]>([]);
  const balanceStore = writable<number>(0);

  // Update balance whenever wallet changes
  walletStore.subscribe((w) => {
    balanceStore.set(w?.balance_usdt || 0);
  });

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

  return {
    subscribe: sessionStore.subscribe,
    setSession: (session: PlayerSession | null) => persist(session),
    wallet: walletStore,
    transactions: transactionsStore,
    balance: balanceStore,
    setWalletData: (wallet: Wallet | null) => walletStore.set(wallet),
    setTransactions: (transactions: Transaction[]) => transactionsStore.set(transactions),
    logout: () => {
      persist(null);
      walletStore.set(null);
      transactionsStore.set([]);
    },
    addEmail: (email: string) => {
      sessionStore.update((current) => {
        if (!current) return null;
        return { ...current, email, feeWaiverEligible: true };
      });
    },
    activate2FA: () => {
      sessionStore.update((current) => {
        if (!current) return null;
        return { ...current, is2fa: true };
      });
    },
    completeKyc: () => {
      sessionStore.update((current) => {
        if (!current) return null;
        return { ...current, kyc: 'pending' };
      });
    }
  };
}

export const authStore = createAuthStore();
