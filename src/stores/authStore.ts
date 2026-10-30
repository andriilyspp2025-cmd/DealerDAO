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
<<<<<<< HEAD
    // The session is set only by the data layer (Supabase Auth) — no mock logins.
    setSession: (session: PlayerSession | null) => {
      persist(session);
=======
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
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
    },
    logout: () => {
      persist(null);
    },

    // ── Below: local "Security center" methods. They do NOT write to the DB
    //    and do NOT auto-approve KYC. Server-side implementation is TODO. ──
    addEmail: (email: string) => {
      update((current) => {
        if (!current) return null;
        const updated = { ...current, email, feeWaiverEligible: true };
        persist(updated);
        return updated;
      });
    },
    activate2FA: () => {
      // TODO(server): enabling 2FA is a server-side operation.
      update((current) => {
        if (!current) return null;
        const updated: PlayerSession = { ...current, is2fa: true };
        persist(updated);
        return updated;
      });
    },
    completeKyc: () => {
<<<<<<< HEAD
      // TODO(server): KYC runs through Sumsub/provider on the server.
      // Here we only mark it "pending" — no auto-approval, no VIP.
=======
      // THE LIMIT INCREASE TO $50,000+ HAPPENS ONLY AFTER KYC
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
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
