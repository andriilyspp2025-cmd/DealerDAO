<script lang="ts">
  import { authStore, type PlayerSession } from '../../stores/authStore';
  import { AUTH_TEXT } from '../../constants/auth';

  let { session }: { session: PlayerSession } = $props();

  let twoFactorCode = $state('');
  let twoFactorMsg = $state('');

  function handleActivate2FA() {
    if (twoFactorCode.trim().length !== 6) {
      twoFactorMsg = AUTH_TEXT.dashboard.stage2InvalidCodeError;
      return;
    }
    authStore.activate2FA();
    twoFactorMsg = AUTH_TEXT.dashboard.stage2SuccessMsg;
    twoFactorCode = '';
  }
</script>

<div class="p-4 rounded-xl bg-surface-elevated border border-border space-y-3 text-xs">
  <div class="flex items-center justify-between">
    <div>
      <strong class="text-white text-sm block">{AUTH_TEXT.dashboard.stage2CardTitle}</strong>
      <span class="text-gray-400">{AUTH_TEXT.dashboard.stage2CardDesc}</span>
    </div>
    {#if session.is2fa}
      <span class="badge-verified">{AUTH_TEXT.dashboard.stage2BadgeActive}</span>
    {/if}
  </div>

  {#if !session.is2fa}
    <div class="flex gap-2">
      <input 
        type="text" 
        maxlength="6" 
        placeholder={AUTH_TEXT.dashboard.stage2Placeholder} 
        bind:value={twoFactorCode}
        class="input-base w-28 text-center font-mono font-bold tracking-widest text-sm"
      />
      <button 
        type="button" 
        class="btn-secondary text-xs"
        onclick={handleActivate2FA}
      >{AUTH_TEXT.dashboard.stage2ActivateButton}</button>
    </div>
    {#if twoFactorMsg}
      <p class="text-accent-green text-xs">{twoFactorMsg}</p>
    {/if}
  {/if}
</div>
