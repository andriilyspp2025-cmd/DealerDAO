<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { session, balance, type PlayerSession } from '../stores/authStore';
  import { authStore } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import { initSupabaseAuthListener } from '../lib/api/auth';
  import IconMenu from './icons/IconMenu.svelte';
  import DesktopNavLinks from './header/DesktopNavLinks.svelte';
  import UserNavActions from './header/UserNavActions.svelte';
  import MobileDrawer from './header/MobileDrawer.svelte';

  let currentSession = $state<PlayerSession | null>(null);
  let currentBalance = $state(0);
  let isMobileMenuOpen = $state(false);

  let sessionUnsubscribe: () => void;
  let balanceUnsubscribe: () => void;

  sessionUnsubscribe = session.subscribe((value) => {
    currentSession = value;
    authStore.setSession(value);
  });

  balanceUnsubscribe = balance.subscribe((value) => {
    currentBalance = value || 0;
  });

  onDestroy(() => {
    sessionUnsubscribe?.();
    balanceUnsubscribe?.();
  });

  onMount(() => {
    initSupabaseAuthListener();
  });

  function openAuthModal() {
    modalStore.open('auth');
    isMobileMenuOpen = false;
  }

  function openDepositModal() {
    if (!currentSession) {
      modalStore.open('auth');
      isMobileMenuOpen = false;
      return;
    }
    modalStore.open('deposit');
    isMobileMenuOpen = false;
  }

  function formatBalance(): string {
    return '$' + currentBalance.toFixed(2) + ' USDT';
  }
</script>

<header class="site-header">
  <div class="header-container">
    <!-- Logo -->
    <a href="/" class="flex items-center gap-3">
      <img src="/assets/Logo/logo-main.svg" alt="" class="w-8 h-8" />
      <img src="/assets/Logo/logo-text.svg" alt="DealerDAO" class="h-5" />
    </a>

    <DesktopNavLinks />
    
    <!-- Balance Display (Desktop) -->
    {#if currentSession}
      <button
        type="button"
        class="hidden lg:block py-2 px-4 rounded-lg bg-surface-elevated border border-border hover:bg-white/5 transition-colors"
        onclick={openDepositModal}
      >
        <span class="font-bold text-gold">{formatBalance()}</span>
      </button>
    {/if}
    
    <UserNavActions session={currentSession} onOpenAuth={openAuthModal} onOpenDeposit={openDepositModal} />

    <!-- Mobile Header Trigger & Quick Deposit -->
    <div class="flex items-center gap-2 lg:hidden">
      {#if currentSession}
        <button
          type="button"
          class="py-2 px-3 rounded-lg bg-surface-elevated border border-border hover:bg-white/5 transition-colors"
          onclick={openDepositModal}
        >
          <span class="font-bold text-gold text-sm">{formatBalance()}</span>
        </button>
      {/if}
      
      <button
        type="button"
        class="btn-gold text-xs px-3 py-1.5"
        onclick={openDepositModal}
      >
        <span>+ Deposit</span>
      </button>

      <button
        type="button"
        class="p-2 text-gray-300 hover:text-white focus:outline-none"
        onclick={() => isMobileMenuOpen = !isMobileMenuOpen}
        aria-label="Menu"
      >
        <IconMenu isOpen={isMobileMenuOpen} />
      </button>
    </div>
  </div>

  <MobileDrawer bind:isOpen={isMobileMenuOpen} session={currentSession} onOpenAuth={openAuthModal} />
</header>
