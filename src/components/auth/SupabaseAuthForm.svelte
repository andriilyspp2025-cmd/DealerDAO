<script lang="ts">
  import { t } from '../../stores/langStore';
  import { signInWithEmail, sendMagicLink, supabaseAuthEnabled } from '../../lib/api/auth';

  let email = $state('');
  let password = $state('');
  let status = $state<{ type: 'info' | 'error'; text: string } | null>(null);
  let busy = $state(false);

  async function handleSignIn() {
    if (!email.includes('@') || password.length < 6) {
      status = { type: 'error', text: $t('sbAuthErrorInvalid') };
      return;
    }
    busy = true;
    status = null;
    const result = await signInWithEmail(email.trim(), password);
    busy = false;
    if (!result.ok) {
      status = { type: 'error', text: result.message || $t('sbAuthErrorInvalid') };
    }
  }

  async function handleMagicLink() {
    if (!email.includes('@')) {
      status = { type: 'error', text: $t('sbAuthErrorInvalid') };
      return;
    }
    busy = true;
    status = null;
    await sendMagicLink(email.trim());
    busy = false;
    status = { type: 'info', text: $t('sbAuthMagicLinkSent') };
  }
</script>

<div class="panel-dark space-y-3">
  <h3 class="text-sm font-bold text-white">{$t('sbAuthTitle')}</h3>

  <div>
    <label for="sb-email" class="form-label">{$t('sbAuthEmailLabel')}</label>
    <input
      id="sb-email"
      type="email"
      bind:value={email}
      placeholder={$t('sbAuthEmailPlaceholder')}
      class="input-base text-sm"
      autocomplete="email"
    />
  </div>

  <div>
    <label for="sb-password" class="form-label">{$t('sbAuthPasswordLabel')}</label>
    <input
      id="sb-password"
      type="password"
      bind:value={password}
      placeholder={$t('sbAuthPasswordPlaceholder')}
      class="input-base text-sm"
      autocomplete="current-password"
    />
  </div>

  {#if status}
    <div class={status.type === 'error' ? 'alert-error' : 'alert-info'}>
      {status.text}
    </div>
  {/if}

  <div class="flex gap-2">
    <button type="button" class="btn-gold text-xs flex-1 py-2.5" disabled={busy} onclick={handleSignIn}>
      {$t('sbAuthSignIn')}
    </button>
    <button type="button" class="btn-secondary text-xs flex-1 py-2.5" disabled={busy} onclick={handleMagicLink}>
      {$t('sbAuthMagicLink')}
    </button>
  </div>

  {#if !supabaseAuthEnabled()}
    <p class="text-[11px] text-gray-400">{$t('sbAuthMockNote')}</p>
  {/if}
</div>
