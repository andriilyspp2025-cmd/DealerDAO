<script lang="ts">
  import IconShield from '../icons/IconShield.svelte';
  import type { PlayerSession } from '../../stores/authStore';
<<<<<<< HEAD
  import { signOut } from '../../lib/api/auth';
=======
  import { authStore } from '../../stores/authStore';
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
  import { currentLang, t } from '../../stores/langStore';
  import { MOBILE_DRAWER_LINKS } from '../../constants/navigation';

  let {
    isOpen = $bindable(false),
    session,
    onOpenAuth
  }: {
    isOpen: boolean;
    session: PlayerSession | null;
    onOpenAuth: () => void;
  } = $props();

  let lang = $state<'uk' | 'en'>('uk');
  currentLang.subscribe(val => lang = val);

  function close() {
    isOpen = false;
  }

  function handleLogout() {
<<<<<<< HEAD
    signOut();
=======
    authStore.logout();
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
    close();
  }
</script>

{#if isOpen}
  <div class="mobile-drawer-panel">
    <nav class="flex flex-col space-y-3">
      {#each MOBILE_DRAWER_LINKS as link}
        <a href={link.href} class="nav-link text-base py-1 {link.isSpecial ? 'text-gold' : ''}" onclick={close}>
          {link.label}
        </a>
      {/each}
    </nav>

    <div class="pt-4 border-t border-border flex flex-col gap-3">
      {#if session}
        <button
          type="button"
          class="btn-secondary w-full justify-between"
          onclick={() => { onOpenAuth(); close(); }}
        >
          <span>👤 {session.nickname} ({session.tierLabel.split(':')[0]})</span>
<<<<<<< HEAD
          <span class="text-gold font-bold flex items-center gap-1.5"><IconShield size={14} /> {$t('mobileLimits')}</span>
=======
          <span class="text-gold font-bold">🛡️ {$t('mobileLimits')}</span>
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
        </button>
        <button
          type="button"
          class="btn-secondary w-full text-accent-red hover:border-accent-red/40 hover:text-accent-red"
          onclick={handleLogout}
        >⏻ {$t('menuLogout')}</button>
      {:else}
        <button
          type="button"
          class="btn-secondary w-full"
          onclick={() => { onOpenAuth(); close(); }}
        >
          {$t('navSignIn')}
        </button>
      {/if}

      <div class="flex justify-center gap-2 pt-2">
        <button
          type="button"
          class={lang === 'en' ? 'lang-btn-active' : 'lang-btn-inactive'}
          onclick={() => currentLang.setLang('en')}
        >English</button>
        <button
          type="button"
          class={lang === 'uk' ? 'lang-btn-active' : 'lang-btn-inactive'}
          onclick={() => currentLang.setLang('uk')}
        >{$t('langUa')}</button>
      </div>
    </div>
  </div>
{/if}
