<script lang="ts">
  import EditorialIcon from '../icons/EditorialIcon.svelte';
  import type { PlayerSession } from '../../stores/authStore';
  import { AUTH_TEXT } from '../../constants/auth';

  let { session }: { session: PlayerSession } = $props();

  let tierBadgeClass = $derived(
    session.tier === 'tier_2'
      ? 'badge-vip'
      : session.tier === 'tier_1'
      ? 'badge-verified'
      : 'badge-gold'
  );
</script>

<div class="panel-gold flex items-center gap-4">
  <EditorialIcon name="user" size={44} />
  <div class="flex-1 min-w-0 space-y-1">
    <div class="flex items-center gap-2 flex-wrap">
      <strong class="text-white text-base truncate">{session.nickname}</strong>
      <span class="text-xs font-mono text-gray-400 bg-white/5 px-1.5 py-0.5 rounded">#{session.id}</span>
      <span class={tierBadgeClass}>
        {session.tierLabel}
      </span>
    </div>
    <div class="text-xs text-gray-400 font-mono flex items-center gap-1.5 truncate">
      <span>{AUTH_TEXT.dashboard.profileMpcLabel}</span>
      <code class="text-gray-300">{session.wallet ? `${session.wallet.slice(0, 6)}...${session.wallet.slice(-4)}` : 'Loading wallet…'}</code>
    </div>
    <div class="text-xs text-gray-300">
      {AUTH_TEXT.dashboard.profileUsedTodayLabel} <strong>${session.dailyUsed}.00</strong> / <strong>${session.dailyLimit.toLocaleString('en-US')}.00 USDT</strong>
      {#if session.tier === 'tier_2'}
        <span class="text-gold font-bold ml-1">{AUTH_TEXT.dashboard.profileVipUnlimited}</span>
      {/if}
    </div>
  </div>
</div>
