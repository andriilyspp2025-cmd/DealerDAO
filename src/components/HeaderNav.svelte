<script lang="ts">
  import { sitePath } from '../lib/site-path';
  import { playerText } from "../i18n/player";
  import { onMount } from 'svelte';
  import { session, balance } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import { initSupabaseAuthListener } from '../lib/api/auth';
  import { MOBILE_DRAWER_LINKS } from '../constants/navigation';
  import IconMenu from './icons/IconMenu.svelte';
  import DesktopNavLinks from './header/DesktopNavLinks.svelte';
  import UserNavActions from './header/UserNavActions.svelte';
  import ThemeToggle from './header/ThemeToggle.svelte';
  import MobileDrawer from './header/MobileDrawer.svelte';

  let isMobileMenuOpen = $state(false);
  let currentHref = $state('');
  let menuButton: HTMLButtonElement;

  onMount(() => {
    initSupabaseAuthListener();

    const base = sitePath('/').slice(0, -1);
    const links = new Set(MOBILE_DRAWER_LINKS.map(({ href }) => href));
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let frame = 0;

    const syncCurrentLink = () => {
      const path = location.pathname.slice(base.length).replace(/\/$/, '') || '/';
      const section = path === '/' ? '/' + location.hash : '';
      if (links.has(section)) currentHref = section;
      else if (path.startsWith('/room/')) currentHref = '/live-rooms';
      else if (path === '/dealer-application') currentHref = '/dealer';
      else currentHref = links.has(path) ? path : '';
    };

    syncCurrentLink();
    document.addEventListener('astro:after-swap', () => {
      isMobileMenuOpen = false;
      syncCurrentLink();
    }, options);
    window.addEventListener('hashchange', syncCurrentLink, options);
    document.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest('a[href]');
      if (!(link instanceof HTMLAnchorElement) || !link.hash || link.origin !== location.origin) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncCurrentLink);
    }, options);
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
    };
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
    <a href={sitePath('/')} class="brand-mark flex items-center gap-2" translate="no">
      <img src={sitePath('/assets/Logo/logo-mini.svg')} alt="" width="32" height="32" class="w-8 h-8" />
      <span>Dealer<span>DAO</span></span>
    </a>

    <DesktopNavLinks {currentHref} />

    <div class="flex items-center gap-1 sm:gap-2 lg:hidden">
      <ThemeToggle />
      <button type="button" class="btn-gold min-h-11 text-xs px-3 py-1.5" data-magnetic onclick={openDepositModal}>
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
      <ThemeToggle />
      <UserNavActions session={currentSession} onOpenAuth={openAuthModal} onOpenDeposit={openDepositModal} />
    </div>
  </div>

  <MobileDrawer bind:isOpen={isMobileMenuOpen} session={currentSession} {currentHref} onOpenAuth={openAuthModal} />
  <div class="scroll-progress" data-scroll-progress aria-hidden="true"></div>
</header>
