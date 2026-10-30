import { writable } from 'svelte/store';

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
    // Lets the data layer (Supabase) set a mapped session.
    setSession: (session: PlayerSession | null) => {
      persist(session);
    },
    loginFast: (nickname: string, country: string, email: string | null = null, usState?: string) => {
      const randomId = 'PLR-' + Math.floor(10000 + Math.random() * 90000);
      const generatedWallet = '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      const newSession: PlayerSession = {
        id: randomId,
        nickname,
        country: country === 'US' && usState ? `US-${usState}` : country,
        usState,
        email: email || null,
        wallet: generatedWallet,
        tier: 'tier_0',
        tierLabel: 'Tier 0: Unverified',
        dailyLimit: 100,
        dailyUsed: 0,
        is2fa: false,
        kyc: 'none',
        feeWaiverEligible: Boolean(email)
      };
      persist(newSession);
    },
    loginWeb3: (address = '0x71C83e448bDE44aA0aFE21689b91950e9DAE319e') => {
      const newSession: PlayerSession = {
        id: 'PLR-' + Math.floor(10000 + Math.random() * 90000),
        nickname: 'Web3_Player',
        country: 'UA',
        email: null,
        wallet: address,
        tier: 'tier_0',
        tierLabel: 'Tier 0: Unverified',
        dailyLimit: 100,
        dailyUsed: 0,
        is2fa: false,
        kyc: 'none',
        feeWaiverEligible: false
      };
      persist(newSession);
    },
    loginGoogle: () => {
      const newSession: PlayerSession = {
        id: 'PLR-' + Math.floor(10000 + Math.random() * 90000),
        nickname: 'Google_Player',
        country: 'UA',
        email: 'user@gmail.com',
        wallet: '0x98Fc4E255d491fEb9fD5b0A2E2A6e87De430F931',
        tier: 'tier_0',
        tierLabel: 'Tier 0: Unverified',
        dailyLimit: 100,
        dailyUsed: 0,
        is2fa: false,
        kyc: 'none',
        feeWaiverEligible: true
      };
      persist(newSession);
    },
    addEmail: (email: string) => {
      update((current) => {
        if (!current) return null;
        const updated = {
          ...current,
          email,
          feeWaiverEligible: true
        };
        persist(updated);
        return updated;
      });
    },
    activate2FA: () => {
      update((current) => {
        if (!current) return null;
        const updated: PlayerSession = {
          ...current,
          is2fa: true,
          tier: current.tier === 'tier_2' ? 'tier_2' : 'tier_1',
          tierLabel: current.tier === 'tier_2' ? 'Tier 2: Full Verified (VIP)' : 'Tier 1: 2FA & Whitelist',
          dailyLimit: current.tier === 'tier_2' ? 50000 : 2000
        };
        persist(updated);
        return updated;
      });
    },
    completeKyc: () => {
      // THE LIMIT INCREASE TO $50,000+ HAPPENS ONLY AFTER KYC
      update((current) => {
        if (!current) return null;
        const updated: PlayerSession = {
          ...current,
          kyc: 'verified_tier_2',
          tier: 'tier_2',
          tierLabel: 'Tier 2: Full Verified (VIP)',
          dailyLimit: 50000
        };
        persist(updated);
        return updated;
      });
    },
    logout: () => {
      persist(null);
    }
  };
}

export const authStore = createAuthStore();
