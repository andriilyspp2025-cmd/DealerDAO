<script lang="ts">
  import { type PlayerSession } from "../../stores/authStore";
  import { playerText } from "../../i18n/player";
  import { AUTH_TEXT } from "../../constants/auth";

  let { session }: { session: PlayerSession } = $props();

  let twoFactorMsg = $state("");

  function handleActivate2FA() {
    twoFactorMsg =
      "Security setup is not available yet. No verification status has changed.";
  }
</script>

<div
  class="p-4 rounded-xl bg-surface-elevated border border-border space-y-3 text-xs"
>
  <div class="flex items-center justify-between">
    <div>
      <strong class="text-white text-sm block"
        >{AUTH_TEXT.dashboard.stage2CardTitle}</strong
      >
      <span class="text-gray-400">{AUTH_TEXT.dashboard.stage2CardDesc}</span>
    </div>
    {#if session.is2fa}
      <span class="badge-verified">{AUTH_TEXT.dashboard.stage2BadgeActive}</span
      >
    {/if}
  </div>

  {#if !session.is2fa}
    <div class="flex gap-2">
      <button
        type="button"
        class="btn-secondary text-xs"
        onclick={handleActivate2FA}
        >{AUTH_TEXT.dashboard.stage2ActivateButton}</button
      >
    </div>
    {#if twoFactorMsg}
      <p class="text-accent-green text-xs">{$playerText(twoFactorMsg)}</p>
    {/if}
  {/if}
</div>
