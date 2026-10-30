<script lang="ts">
  import IconShield from '../icons/IconShield.svelte';
  import type { PlayerSession } from '../../stores/authStore';
<<<<<<< HEAD
  import { signOut } from '../../lib/api/auth';
=======
  import { authStore } from '../../stores/authStore';
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
  import { currentLang, t } from '../../stores/langStore';
  import { modalStore } from '../../stores/modalStore';
  import IconDeposit from '../icons/IconDeposit.svelte';

  let {
    session,
    onOpenAuth,
    onOpenDeposit
  }: {
    session: PlayerSession | null;
    onOpenAuth: () => void;
    onOpenDeposit: () => void;
  } = $props();

  let lang = $state<'uk' | 'en'>('uk');
  currentLang.subscribe(val => lang = val);

  let isProfileOpen = $state(false);

  function toggleProfile() {
    isProfileOpen = !isProfileOpen;
  }

  function openSecurityCenter() {
    isProfileOpen = false;
    onOpenAuth();
  }

  function handleLogout() {
    isProfileOpen = false;
<<<<<<< HEAD
    signOut();
=======
    authStore.logout();
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
    modalStore.close();
  }
</script>

<div class="hidden lg:flex items-center gap-3">
  {#if session}
    <div class="relative">
      <button
        type="button"
        class="user-badge-btn"
        aria-haspopup="menu"
        aria-expanded={isProfileOpen}
        onclick={toggleProfile}
      >
        <span class="w-2 h-2 rounded-full bg-accent-green shadow-[0_0_6px_#22c55e]"></span>
        <span class="truncate max-w-[120px]">{session.nickname}</span>
        <span class="text-gray-400 text-[10px]">{isProfileOpen ? '▲' : '▼'}</span>
      </button>

      {#if isProfileOpen}
        <!-- Backdrop to close dropdown -->
        <button
          type="button"
          class="fixed inset-0 z-40 cursor-default"
          aria-label="Close menu"
          onclick={() => isProfileOpen = false}
        ></button>

        <div
          class="absolute right-0 top-full mt-2 w-64 z-50 rounded-xl bg-surface-elevated border border-border shadow-2xl p-4 space-y-3 animate-in"
          role="menu"
        >
          <div class="flex items-center gap-3">
            <div class="avatar-circle !w-10 !h-10 text-base">👤</div>
            <div class="min-w-0">
              <div class="text-sm font-bold text-white truncate">{session.nickname}</div>
              <div class="text-[11px] text-gray-400 truncate">{session.tierLabel}</div>
            </div>
          </div>

          <div class="text-[11px] font-mono text-gray-400 bg-black/40 border border-border rounded-lg px-2.5 py-1.5 truncate">
            {session.wallet.slice(0, 8)}…{session.wallet.slice(-6)}
          </div>

          <div class="pt-2 border-t border-border space-y-1.5">
            <button
              type="button"
              class="w-full text-left text-xs font-semibold text-gray-300 hover:text-gold px-2 py-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
              role="menuitem"
              onclick={openSecurityCenter}
<<<<<<< HEAD
            ><span class="flex items-center gap-1.5"><IconShield size={14} /> {$t('menuSecurityCenter')}</span></button>
=======
            >🛡️ {$t('menuSecurityCenter')}</button>
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
            <button
              type="button"
              class="w-full text-left text-xs font-semibold text-gray-300 hover:text-accent-red px-2 py-2 rounded-lg hover:bg-accent-red/10 transition-colors cursor-pointer"
              role="menuitem"
              onclick={handleLogout}
            >⏻ {$t('menuLogout')}</button>
          </div>
        </div>
      {/if}
    </div>
  {:else}
    <button
      type="button"
      class="btn-secondary text-xs"
      onclick={onOpenAuth}
    >
      {$t('navSignIn')}
    </button>
  {/if}

  <button
    type="button"
    class="btn-gold text-xs px-4 py-2"
    onclick={onOpenDeposit}
  >
    <IconDeposit size={14} stroke-width={2.5} />
    <span>{$t('navDeposit')}</span>
  </button>

  <div class="lang-switcher-box">
    <button
      type="button"
      class={lang === 'en' ? 'lang-btn-active' : 'lang-btn-inactive'}
      onclick={() => currentLang.setLang('en')}
    >EN</button>
    <button
      type="button"
      class={lang === 'uk' ? 'lang-btn-active' : 'lang-btn-inactive'}
      onclick={() => currentLang.setLang('uk')}
    >UA</button>
  </div>
</div>
