<script lang="ts">
  import type { PlayerSession } from '../../stores/authStore';
  import { currentLang, t } from '../../stores/langStore';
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
</script>

<div class="hidden lg:flex items-center gap-3">
  {#if session}
    <button 
      type="button" 
      class="user-badge-btn"
      onclick={onOpenAuth}
    >
      <span class="w-2 h-2 rounded-full bg-accent-green shadow-[0_0_6px_#22c55e]"></span>
      <span class="truncate max-w-[120px]">{session.nickname}</span>
      <span class="text-[10px] text-gold bg-black/40 px-1.5 py-0.5 rounded">
        {session.tier === 'tier_2' ? 'Tier 2 (VIP)' : session.tier === 'tier_1' ? 'Tier 1 ($2K)' : 'Tier 0 ($100)'}
      </span>
      <span class="text-gray-400">🛡️</span>
    </button>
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
