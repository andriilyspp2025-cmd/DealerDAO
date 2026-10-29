<script lang="ts">
  import { authStore } from '../../stores/authStore';
  import { AUTH_TEXT } from '../../constants/auth';
  import IconWeb3 from '../icons/IconWeb3.svelte';
  import IconVault from '../icons/IconVault.svelte';
</script>

<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
  <button 
    type="button"
    class="action-tile group"
    onclick={() => authStore.loginWeb3()}
  >
    <div class="flex items-center gap-2 text-gold font-semibold text-xs mb-1">
      <IconWeb3 />
      <span>{AUTH_TEXT.guest.web3ButtonTitle}</span>
    </div>
    <span class="text-[11px] text-gray-400">{AUTH_TEXT.guest.web3ButtonDesc}</span>
  </button>

  <button 
    type="button"
    class="action-tile group"
    onclick={() => authStore.loginGoogle()}
  >
    <div class="flex items-center gap-2 text-gold font-semibold text-xs mb-1">
      <IconVault />
      <span>{AUTH_TEXT.guest.mpcButtonTitle}</span>
    </div>
    <span class="text-[11px] text-gray-400">{AUTH_TEXT.guest.mpcButtonDesc}</span>
  </button>
</div>
