<script lang="ts">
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

  onMount(() => {
    initSupabaseAuthListener();
  });

  let currentSession = $derived($session);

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

<header data-i18n-ignore class="site-header">
  <div class="header-container">
    <a href="/" class="flex items-center gap-3">
      <img src="/assets/Logo/logo-main.svg" alt="" class="w-8 h-8" />
      <img src="/assets/Logo/logo-text.svg" alt="DealerDAO" class="h-5" />
    </a>

    <DesktopNavLinks />

    <div class="flex items-center gap-2 lg:hidden">
      <button type="button" class="btn-gold text-xs px-3 py-1.5" onclick={openDepositModal}>
        <span>{$playerText(currentSession ? '$' + $balance.toFixed(2) + ' USDT' : '+ Deposit')}</span>
      </button>

      <button
        type="button"
        class="p-2 text-gray-300 hover:text-white focus:outline-none"
        onclick={() => isMobileMenuOpen = !isMobileMenuOpen}
        aria-label={$playerText("Menu")}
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
