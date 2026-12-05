<script lang="ts">
  import EditorialIcon from '../icons/EditorialIcon.svelte';
  import { sitePath } from '../../lib/site-path';
  import { playerText } from "../../i18n/player";
  import IconShield from '../icons/IconShield.svelte';
  import type { PlayerSession } from '../../stores/authStore';
  import { signOut } from '../../lib/api/auth';
  import { currentLang, t } from '../../stores/langStore';
  import { MOBILE_DRAWER_LINKS } from '../../constants/navigation';

  let {
    isOpen = $bindable(false),
    session,
    currentHref,
    onOpenAuth
  }: {
    isOpen: boolean;
    session: PlayerSession | null;
    currentHref: string;
    onOpenAuth: () => void;
  } = $props();

  let lang = $derived($currentLang);

  function close() {
    isOpen = false;
  }

  function handleLogout() {
    void signOut().catch(console.error);
    close();
  }
</script>

<div id="mobile-navigation" class="mobile-drawer-panel" hidden={!isOpen}>
  <nav aria-label={$playerText("Menu")} class="flex flex-col space-y-3">
    {#each MOBILE_DRAWER_LINKS as link}
      <a href={sitePath(link.href)} class="nav-link text-base py-1 {link.isSpecial ? 'text-gold' : ''}" aria-current={currentHref === link.href ? (link.href.includes('#') ? 'location' : 'page') : undefined} onclick={close}>
        {$playerText(link.label)}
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
        <span class="flex items-center gap-2"><EditorialIcon name="user" size={20} /> {session.nickname} ({session.tierLabel.split(':')[0]})</span>
        <span class="text-gold font-bold flex items-center gap-1.5"><IconShield size={14} /> {$t('mobileLimits')}</span>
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
