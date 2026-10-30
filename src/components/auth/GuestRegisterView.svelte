<script lang="ts">
  import { authStore } from '../../stores/authStore';
  import { AUTH_TEXT } from '../../constants/auth';
  import IconUserAdd from '../icons/IconUserAdd.svelte';
  import FastConnectButtons from './FastConnectButtons.svelte';
  import NicknameInput from './NicknameInput.svelte';
  import CountrySelect from './CountrySelect.svelte';
  import UsStateSelector from './UsStateSelector.svelte';
  import EmailOptionalInput from './EmailOptionalInput.svelte';
  import TermsCheckbox from './TermsCheckbox.svelte';
  import SupabaseAuthForm from './SupabaseAuthForm.svelte';

  let nickname = $state('');
  let country = $state('');
  let usState = $state('');
  let isStateRestricted = $state(false);
  let email = $state('');
  let ageAgreed = $state(false);
  let statusMessage = $state('');

  let isUs = $derived(country === 'US');
  let canSubmit = $derived(Boolean(
    nickname.trim().length >= 3 &&
    country &&
    (!isUs || (usState && !isStateRestricted)) &&
    ageAgreed
  ));

  function handleRegister(e: SubmitEvent) {
    e.preventDefault();
    if (!canSubmit) {
      if (isUs && isStateRestricted) {
        statusMessage = AUTH_TEXT.guest.errorStateRestricted;
      } else {
        statusMessage = AUTH_TEXT.guest.errorFillRequired;
      }
      return;
    }
    authStore.loginFast(nickname.trim(), country, email.trim() || null, isUs ? usState : undefined);
    statusMessage = '';
  }
</script>

<div class="space-y-6">
  <div class="flex items-center gap-3">
    <div class="icon-box-gold">
      <IconUserAdd size={40} />
    </div>
    <div>
      <h2 class="text-xl font-bold text-white">{AUTH_TEXT.guest.title}</h2>
      <p class="text-xs text-gray-400">{AUTH_TEXT.guest.subtitle}</p>
    </div>
  </div>

  <FastConnectButtons />

  <SupabaseAuthForm />

  <div class="relative flex items-center justify-center my-4">
    <div class="border-t border-border w-full"></div>
    <span class="bg-surface px-3 text-[11px] uppercase tracking-wider text-gray-500 font-semibold absolute">{AUTH_TEXT.guest.dividerText}</span>
  </div>

  <form onsubmit={handleRegister} class="space-y-4">
    <NicknameInput bind:nickname />
    <CountrySelect bind:country />

    {#if isUs}
      <UsStateSelector bind:usState bind:isRestricted={isStateRestricted} />
    {/if}

    <EmailOptionalInput bind:email />
    <TermsCheckbox bind:checked={ageAgreed} />

    <div class="alert-info flex items-center gap-2">
      <span class="text-gold font-bold">ℹ</span>
      <span><strong>{AUTH_TEXT.guest.initialLimitNoticeTitle}</strong> {AUTH_TEXT.guest.initialLimitNoticeBody}</span>
    </div>

    {#if statusMessage}
      <div class="alert-error">
        {statusMessage}
      </div>
    {/if}

    <button 
      type="submit" 
      class="btn-gold w-full py-3"
      disabled={!canSubmit}
      style={!canSubmit ? 'opacity: 0.5; cursor: not-allowed;' : ''}
    >
      {AUTH_TEXT.guest.submitButton}
    </button>
  </form>
</div>
