<script lang="ts">
  import { onMount } from 'svelte';
  import { authStore, type PlayerSession } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import { initSupabaseAuthListener } from '../lib/api/auth';
  import IconMenu from './icons/IconMenu.svelte';
  import DesktopNavLinks from './header/DesktopNavLinks.svelte';
  import UserNavActions from './header/UserNavActions.svelte';
  import MobileDrawer from './header/MobileDrawer.svelte';

  let session = $state<PlayerSession | null>(null);
  authStore.subscribe(value => session = value);

  let isMobileMenuOpen = $state(false);

  onMount(() => {
    // Sync Supabase Auth → player badge (when env is configured).
    initSupabaseAuthListener();
  });

  function openAuthModal() {
    modalStore.open('auth');
    isMobileMenuOpen = false;
  }

  function openDepositModal() {
    // Deposit requires a confirmed session.
    if (!session) {
      modalStore.open('auth');
      isMobileMenuOpen = false;
      return;
    }
    modalStore.open('deposit');
    isMobileMenuOpen = false;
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
    <UserNavActions {session} onOpenAuth={openAuthModal} onOpenDeposit={openDepositModal} />

    <!-- Mobile Header Trigger & Quick Deposit -->
    <div class="flex items-center gap-2 lg:hidden">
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

  <MobileDrawer bind:isOpen={isMobileMenuOpen} {session} onOpenAuth={openAuthModal} />
</header>
