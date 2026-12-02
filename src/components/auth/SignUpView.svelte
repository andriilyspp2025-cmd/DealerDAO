<script lang="ts">
  import { sitePath } from '../../lib/site-path';
  import { onDestroy } from 'svelte';
  import { t } from '../../stores/langStore';
  import { currentLang } from '../../stores/langStore';
  import { signUp, checkNicknameAvailable } from '../../lib/api/auth';
  import { COUNTRIES } from '../../data/countries';
  import { US_STATES, getUsStateByCode } from '../../data/us-states';
  import { isCountryBlocked } from '../../data/blocked-countries';
  import Select from '../ui/Select.svelte';
  import type { SelectOption } from '../ui/Select.svelte';

  let {
    onBack,
    onConfirmEmail,
    onAuthenticated
  }: {
    onBack: () => void;
    onConfirmEmail: (email: string) => void;
    onAuthenticated: () => void;
  } = $props();

  let nickname = $state('');
  let email = $state('');
  let password = $state('');
  let country = $state('');
  let usState = $state('');
  let acceptedTerms = $state(false);

  let nicknameStatus = $state<'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'unknown'>('idle');
  let error = $state('');
  let busy = $state(false);
  let nicknameTimer: ReturnType<typeof setTimeout> | undefined;
  let nicknameSeq = 0;

  let lang = $derived($currentLang);

  const name = (n_en: string, n_ua: string) => (lang === 'uk' ? n_ua : n_en);

  let countryOptions = $derived<SelectOption[]>(
    COUNTRIES.map((c) => ({ value: c.code, label: name(c.name_en, c.name_ua) }))
  );
  let stateOptions = $derived<SelectOption[]>(
    US_STATES.map((s) => ({ value: s.code, label: name(s.name_en, s.name_ua) }))
  );

  let nicknameValid = $derived(/^[A-Za-z0-9_]{3,20}$/.test(nickname.trim()));
  let countryBlocked = $derived(isCountryBlocked(country));
  let stateBlocked = $derived(country === 'US' && !!usState && getUsStateByCode(usState)?.status !== 'allowed');

  function passwordScore(p: string): number {
    let score = 0;
    if (p.length >= 10) score += 2;
    else if (p.length >= 6) score += 1;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score += 1;
    if (/\d/.test(p)) score += 1;
    if (/[^A-Za-z0-9]/.test(p)) score += 1;
    return Math.min(score, 4);
  }

  let strength = $derived(passwordScore(password));
  let strengthLabel = $derived(
    strength <= 1 ? $t('authStrengthWeak') : strength <= 2 ? $t('authStrengthMedium') : $t('authStrengthStrong')
  );
  let strengthColor = $derived(
    strength <= 1 ? 'bg-error' : strength <= 2 ? 'bg-warning' : 'bg-success'
  );

  onDestroy(() => { clearTimeout(nicknameTimer); nicknameSeq += 1; });

  function onNicknameChange() {
    ++nicknameSeq;
    nicknameStatus = 'idle';
    if (nicknameTimer) clearTimeout(nicknameTimer);
    const value = nickname.trim();
    // Skip the RPC if the format is invalid (3–20 chars, letters/digits/_).
    if (!/^[A-Za-z0-9_]{3,20}$/.test(value)) {
      nicknameStatus = 'invalid';
      return;
    }
    nicknameStatus = 'checking';
    const seq = ++nicknameSeq;
    nicknameTimer = setTimeout(async () => {
      const result = await checkNicknameAvailable(value);
      // Ignore stale responses (a newer keystroke already superseded this check).
      if (seq !== nicknameSeq) return;
      nicknameStatus = result === 'available' ? 'available' : result === 'taken' ? 'taken' : 'unknown';
    }, 400);
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    error = '';

    if (!nicknameValid) { error = $t('authNicknameInvalid'); return; }
    if (nicknameStatus === 'taken') { error = $t('authNicknameTaken'); return; }
    if (!country || (country === 'US' && !usState)) { error = $t('authErrorGeneric'); return; }
    if (countryBlocked) { error = $t('authCountryBlocked'); return; }
    if (stateBlocked) { error = $t('authErrorInvalidCredentials'); return; }
    if (password.length < 10) { error = $t('authErrorPasswordWeak'); return; }
    if (!acceptedTerms) { error = $t('authErrorGeneric'); return; }

    busy = true;
    const result = await signUp({
      nickname: nickname.trim(),
      email: email.trim(),
      password,
      country,
      usState: country === 'US' ? usState : undefined,
      acceptedTerms
    });
    busy = false;

    if (!result.ok) {
      // Duplicate nickname from the DB unique index → show "taken" here too.
      const msg = (result.error || '').toLowerCase();
      if (result.code === '23505' || msg.includes('profiles_nickname_unique_idx') || msg.includes('duplicate key')) {
        nicknameStatus = 'taken';
        error = $t('authNicknameTaken');
        return;
      }
      error = mapError(result.code);
      return;
    }
    if (result.needsEmailConfirmation) {
      onConfirmEmail(email.trim());
    } else {
      onAuthenticated();
    }
  }

  function mapError(code?: string): string {
    if (code === 'user_already_exists') return $t('authErrorInvalidCredentials');
    if (code === 'weak_password') return $t('authErrorPasswordWeak');
    if (code === 'over_request_rate_limit') return $t('authErrorRateLimit');
    return $t('authErrorGeneric');
  }
</script>

<form onsubmit={handleSubmit} class="space-y-4">
  <h2 class="text-xl font-bold text-white">{$t('authSignUpTitle')}</h2>

  <div>
    <label for="su-nickname" class="form-label">{$t('authNicknameLabel')} <span class="text-gold">*</span></label>
    <input
      id="su-nickname"
      type="text"
      bind:value={nickname}
      oninput={onNicknameChange}
      required
      autocomplete="username"
      class="input-base pr-10"
    />
    <div class="mt-1 text-[11px]">
      {#if nicknameStatus === 'checking'}
        <span class="text-gray-400">{$t('authNicknameChecking')}</span>
      {:else if nicknameStatus === 'available'}
        <span class="text-success">✓ {$t('authNicknameAvailable')}</span>
      {:else if nicknameStatus === 'taken'}
        <span class="text-error">{$t('authNicknameTaken')}</span>
      {:else if nicknameStatus === 'unknown'}
        <span class="text-gray-400">{$t('authNicknameUnknown')}</span>
      {:else if nicknameStatus === 'invalid'}
        <span class="text-gray-400">{$t('authNicknameInvalid')}</span>
      {/if}
    </div>
  </div>

  <div>
    <label for="su-email" class="form-label">{$t('authEmailLabel')} <span class="text-gold">*</span></label>
    <input id="su-email" type="email" bind:value={email} required autocomplete="email" placeholder={$t('authEmailPlaceholder')} class="input-base" />
  </div>

  <div>
    <label for="su-password" class="form-label">{$t('authPasswordLabel')} <span class="text-gold">*</span></label>
    <input id="su-password" type="password" bind:value={password} required autocomplete="new-password" placeholder={$t('authPasswordPlaceholder')} class="input-base" />
    {#if password.length > 0}
      <div class="mt-1.5 space-y-1">
        <div class="progress-track !h-1"><div class="{strengthColor} h-full rounded-full transition-all" style="width: {(strength / 4) * 100}%"></div></div>
        <span class="text-[11px] text-gray-400">{$t('authPasswordStrength')}: <strong class="text-gray-300">{strengthLabel}</strong></span>
      </div>
    {/if}
  </div>

  <div>
    <span class="form-label">{$t('authCountryLabel')} <span class="text-gold">*</span></span>
    <Select bind:value={country} options={countryOptions} placeholder={$t('authCountryLabel')} searchable searchPlaceholder={$t('authCountrySearchPlaceholder')} label={$t('authCountryLabel')} />
    {#if countryBlocked}
      <p class="mt-1.5 text-[11px] text-error">{$t('authCountryBlocked')}</p>
    {/if}
  </div>

  {#if country === 'US'}
    <div>
      <span class="form-label">{$t('authStateLabel')} <span class="text-gold">*</span></span>
      <Select bind:value={usState} options={stateOptions} placeholder={$t('authStateLabel')} label={$t('authStateLabel')} />
      {#if stateBlocked}
        <p class="mt-1.5 text-[11px] text-error">{$t('usStatesNotAllowed')}</p>
      {/if}
    </div>
  {/if}

  <label class="flex items-start gap-3 cursor-pointer select-none text-xs text-gray-300 pt-1">
    <input type="checkbox" bind:checked={acceptedTerms} required class="mt-0.5 rounded border-border text-gold focus:ring-gold bg-black/40" />
    <span>
      {$t('termsCheckbox18')} <a href={sitePath('/terms')} target="_blank" class="text-gold underline">{$t('footerTerms')}</a>, <a href={sitePath('/privacy')} target="_blank" class="text-gold underline">{$t('footerPrivacy')}</a> {$t('andWord')} <a href={sitePath('/responsible-gambling')} target="_blank" class="text-gold underline">{$t('footerResponsible')}</a>.
    </span>
  </label>

  {#if error}
    <div class="alert-error">{error}</div>
  {/if}

  <button type="submit" class="btn-gold w-full py-3" disabled={busy}>
    {$t('authSignUpButton')}
  </button>

  <p class="text-xs text-gray-400 text-center">
    {$t('authHaveAccount')} <button type="button" class="text-gold underline" onclick={onBack}>{$t('authSignInLink')}</button>
  </p>
</form>
