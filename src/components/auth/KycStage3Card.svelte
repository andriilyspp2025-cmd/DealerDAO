<script lang="ts">
  import { authStore, type PlayerSession } from '../../stores/authStore';
  import { AUTH_TEXT } from '../../constants/auth';
  import IconShieldCheck from '../icons/IconShieldCheck.svelte';

  let { session }: { session: PlayerSession } = $props();

  let isKycVerifying = $state(false);

  function handleRunKyc() {
    isKycVerifying = true;
    setTimeout(() => {
      authStore.completeKyc();
      isKycVerifying = false;
    }, 1200);
  }
</script>

<div class="kyc-promo-card {session.tier === 'tier_2' ? 'border-gold shadow-gold-sm' : 'border-border'}">
  <div>
    <strong class="text-gold text-sm block">{AUTH_TEXT.dashboard.stage3CardTitle}</strong>
    <p class="text-gray-400 mt-0.5">
      {AUTH_TEXT.dashboard.stage3CardDesc}
    </p>
  </div>

  {#if session.tier === 'tier_2'}
    <!-- PERSISTENT VERIFIED VIP BADGE -->
    <div class="verified-banner">
      <IconShieldCheck class="shrink-0" />
      <div>
        <strong class="text-white block font-bold text-sm">{AUTH_TEXT.dashboard.stage3VerifiedTitle}</strong>
        <span class="text-gray-300 text-xs">{AUTH_TEXT.dashboard.stage3VerifiedDesc}</span>
      </div>
    </div>
  {:else}
    <button 
      type="button" 
      class="btn-gold w-full py-2.5 text-xs"
      disabled={isKycVerifying}
      onclick={handleRunKyc}
    >
      {#if isKycVerifying}
        <span>{AUTH_TEXT.dashboard.stage3ButtonVerifying}</span>
      {:else}
        <span>{AUTH_TEXT.dashboard.stage3ButtonDefault}</span>
      {/if}
    </button>
  {/if}
</div>
