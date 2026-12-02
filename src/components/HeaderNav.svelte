<script lang="ts">
  import { sitePath } from '../lib/site-path';
  import { playerText } from "../i18n/player";
  import { onMount } from 'svelte';
  import { session, balance } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import { initSupabaseAuthListener } from '../lib/api/auth';
  import IconMenu from './icons/IconMenu.svelte';
  import DesktopNavLinks from './header/DesktopNavLinks.svelte';
  import UserNavActions from './header/UserNavActions.svelte';
  import MobileDrawer from './header/MobileDrawer.svelte';

  let isMobileMenuOpen = $state(false);
  let menuButton: HTMLButtonElement;

  onMount(() => {
    initSupabaseAuthListener();
  });

  let currentSession = $derived($session);

  function closeMobileMenuOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && isMobileMenuOpen) {
      isMobileMenuOpen = false;
      menuButton?.focus();
    }
  }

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
</script>

<svelte:window onkeydown={closeMobileMenuOnEscape} />

<header data-i18n-ignore class="site-header">
  <div class="header-container">
    <a href={sitePath('/')} class="flex items-center gap-3">
      <img src={sitePath('/assets/Logo/logo-main.svg')} alt="" width="32" height="32" class="w-8 h-8" />
      <img src={sitePath('/assets/Logo/logo-text.svg')} alt="DealerDAO" width="88" height="20" class="w-auto h-5" />
    </a>

    <DesktopNavLinks />

    <div class="flex items-center gap-2 lg:hidden">
      <button type="button" class="btn-gold min-h-11 text-xs px-3 py-1.5" onclick={openDepositModal}>
        <span>{$playerText(currentSession ? '$' + $balance.toFixed(2) + ' USDT' : '+ Deposit')}</span>
      </button>

      <button
        bind:this={menuButton}
        type="button"
        class="inline-flex min-h-11 min-w-11 items-center justify-center p-2 text-gray-300 hover:text-white"
        onclick={() => isMobileMenuOpen = !isMobileMenuOpen}
        aria-label={$playerText("Menu")}
        aria-expanded={isMobileMenuOpen}
        aria-controls="mobile-navigation"
      >
        <IconMenu isOpen={isMobileMenuOpen} />
      </button>
    </div>

    <div class="hidden lg:flex items-center gap-3">
      <UserNavActions session={currentSession} onOpenAuth={openAuthModal} onOpenDeposit={openDepositModal} />
    </div>
  </div>

  <MobileDrawer bind:isOpen={isMobileMenuOpen} session={currentSession} onOpenAuth={openAuthModal} />
</header>
