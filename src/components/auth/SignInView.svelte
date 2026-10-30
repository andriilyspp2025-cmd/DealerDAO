<script lang="ts">
  import { t } from '../../stores/langStore';
  import { signIn, sendMagicLink } from '../../lib/api/auth';
  import FastConnectButtons from './FastConnectButtons.svelte';

  let { onSignUp }: { onSignUp: () => void } = $props();

  let identifier = $state('');
  let password = $state('');
  let error = $state('');
  let info = $state('');
  let busy = $state(false);

  async function handleSignIn() {
    error = '';
    info = '';
    if (!identifier.trim() || !password) {
      error = $t('authErrorInvalidCredentials');
      return;
    }
    busy = true;
    const result = await signIn(identifier, password);
    busy = false;
    if (!result.ok) {
      error = mapError(result.code);
    }
  }

  async function handleMagicLink() {
    error = '';
    info = '';
    const email = identifier.trim();
    if (!email.includes('@')) {
      error = $t('authErrorInvalidCredentials');
      return;
    }
    busy = true;
    const result = await sendMagicLink(email);
    busy = false;
    if (!result.ok) {
      error = mapError(result.code);
    } else {
      info = $t('authMagicLinkSent');
    }
  }

  function mapError(code?: string): string {
    if (code === 'invalid_credentials' || code === 'invalid_login_credentials') return $t('authErrorInvalidCredentials');
    if (code === 'email_not_confirmed') return $t('authErrorEmailNotConfirmed');
    if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') return $t('authErrorRateLimit');
    return $t('authErrorGeneric');
  }
</script>

<div class="space-y-4">
  <h2 class="text-xl font-bold text-white">{$t('authSignInTitle')}</h2>

  <FastConnectButtons />

  <div class="relative flex items-center justify-center my-2">
    <div class="border-t border-border w-full"></div>
    <span class="bg-surface px-3 text-[11px] uppercase tracking-wider text-gray-500 font-semibold absolute">{$t('authOrDivider')}</span>
  </div>

  <div>
    <label for="si-identifier" class="form-label">{$t('authIdentifierLabel')}</label>
    <input id="si-identifier" type="text" bind:value={identifier} autocomplete="username" placeholder={$t('authIdentifierPlaceholder')} class="input-base" />
  </div>

  <div>
    <label for="si-password" class="form-label">{$t('authPasswordLabel')}</label>
    <input id="si-password" type="password" bind:value={password} autocomplete="current-password" placeholder={$t('authPasswordPlaceholder')} class="input-base" />
  </div>

  {#if error}
    <div class="alert-error">{error}</div>
  {/if}
  {#if info}
    <div class="alert-success">{info}</div>
  {/if}

  <button type="button" class="btn-gold w-full py-3" disabled={busy} onclick={handleSignIn}>
    {$t('authSignInButton')}
  </button>

  <button type="button" class="btn-secondary w-full py-2.5 text-xs" disabled={busy} onclick={handleMagicLink}>
    {$t('authMagicLinkButton')}
  </button>
  <p class="text-[11px] text-gray-400">{$t('authMagicLinkHint')}</p>

  <p class="text-xs text-gray-400 text-center">
    {$t('authNoAccount')} <button type="button" class="text-gold underline" onclick={onSignUp}>{$t('authSignUpLink')}</button>
  </p>
</div>
