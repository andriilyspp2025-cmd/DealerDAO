<script lang="ts">
  import type { PlayerSession } from '../../stores/authStore';
  import { AUTH_TEXT } from '../../constants/auth';

  let { session }: { session: PlayerSession } = $props();

  let isTier1OrAbove = $derived(session.tier === 'tier_1' || session.tier === 'tier_2');
  let isTier2 = $derived(session.tier === 'tier_2');
</script>

<div class="grid grid-cols-3 gap-2 text-center text-xs">
  <div class="tier-step-active">
    <span class="font-bold text-accent-green block">{AUTH_TEXT.dashboard.stage1Title}</span>
    <span class="text-[11px] text-gray-400">{AUTH_TEXT.dashboard.stage1Subtitle}</span>
  </div>
  <div class={isTier1OrAbove ? 'tier-step-active' : 'tier-step-inactive'}>
    <span class="font-bold {isTier1OrAbove ? 'text-accent-green' : 'text-gray-300'} block">{AUTH_TEXT.dashboard.stage2Title}</span>
    <span class="text-[11px] text-gray-400">{AUTH_TEXT.dashboard.stage2Subtitle}</span>
  </div>
  <div class={isTier2 ? 'tier-step-vip' : 'tier-step-inactive'}>
    <span class="font-bold {isTier2 ? 'text-gold' : 'text-gray-400'} block">{AUTH_TEXT.dashboard.stage3Title}</span>
    <span class="text-[11px] text-gray-400">{AUTH_TEXT.dashboard.stage3Subtitle}</span>
  </div>
</div>
