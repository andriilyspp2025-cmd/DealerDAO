import { writable, derived } from 'svelte/store';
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

  const { subscribe, set, update } = writable<PlayerSession | null>(initial);
  const { subscribe: subscribeWallet, set: setWallet } = writable<Wallet | null>(null);
  const { subscribe: subscribeTransactions, set: setTransactions } = writable<Transaction[]>([]);

  const { subscribe: subscribeBalance } = derived(
    subscribeWallet,
    ($wallet) => $wallet?.balance_usdt || 0
  );

  function persist(session: PlayerSession | null) {
    if (typeof window !== 'undefined') {
      if (session) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    set(session);
  }

  return {
    subscribe,
    wallet: { subscribe: subscribeWallet },
    transactions: { subscribe: subscribeTransactions },
    balance: { subscribe: subscribeBalance },
    setSession: (session: PlayerSession | null) => { persist(session); },
    setWalletData: (wallet: Wallet | null) => { setWallet(wallet); },
    setTransactions: (transactions: Transaction[]) => { setTransactions(transactions); },
    logout: () => {
      persist(null);
      setWallet(null);
      setTransactions([]);
    },
    addEmail: (email: string) => {
      update((current) => {
        if (!current) return null;
        const updated = { ...current, email, feeWaiverEligible: true };
        persist(updated);
        return updated;
      });
    },
    activate2FA: () => {
      update((current) => {
        if (!current) return null;
        const updated: PlayerSession = { ...current, is2fa: true };
        persist(updated);
        return updated;
      });
    },
    completeKyc: () => {
      update((current) => {
        if (!current) return null;
        const updated: PlayerSession = { ...current, kyc: 'pending' };
        persist(updated);
        return updated;
      });
    }
  };
}

export const authStore = createAuthStore();
