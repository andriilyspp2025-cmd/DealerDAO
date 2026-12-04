<script lang="ts">
  import EditorialIcon from '../icons/EditorialIcon.svelte';
  import { onMount } from 'svelte';
  import { t } from '../../stores/langStore';
  import { resendConfirmationEmail } from '../../lib/api/auth';

  let { email, onBack }: { email: string; onBack: () => void } = $props();

  let cooldown = $state(0);
  let sent = $state(false);
  let error = $state('');
  let timer: ReturnType<typeof setInterval> | undefined;

  onMount(() => {
    return () => { if (timer) clearInterval(timer); };
  });

  async function resend() {
    error = '';
    sent = false;
    const result = await resendConfirmationEmail(email);
    if (!result.ok) {
      error = $t('authErrorGeneric');
      return;
    }
    sent = true;
    cooldown = 60;
    timer = setInterval(() => {
      cooldown -= 1;
      if (cooldown <= 0) clearInterval(timer);
    }, 1000);
  }
</script>

<div class="text-center py-6 space-y-4">
  <div><EditorialIcon name="mail" size={44} /></div>
  <h2 class="text-xl font-bold text-white">{$t('authCheckEmailTitle')}</h2>
  <p class="text-sm text-gray-300 max-w-sm mx-auto leading-relaxed">
    {$t('authCheckEmailBody', { email })}
  </p>

  {#if sent}
    <div class="alert-success text-left">{$t('authResendSent')}</div>
  {/if}
  {#if error}
    <div class="alert-error text-left">{error}</div>
  {/if}

  <button type="button" class="btn-gold px-6 py-2.5" disabled={cooldown > 0} onclick={resend}>
    {cooldown > 0 ? $t('authResendCooldown', { s: cooldown }) : $t('authResendButton')}
  </button>

  <p class="text-xs text-gray-400">
    <button type="button" class="text-gold underline" onclick={onBack}>{$t('authSignInLink')}</button>
  </p>
</div>
