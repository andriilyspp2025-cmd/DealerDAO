<script lang="ts">
  import EditorialIcon from '../icons/EditorialIcon.svelte';
  import { t } from '../../stores/langStore';
  import { signInWithOAuth } from '../../lib/api/auth';
  import { isOAuthEnabled } from '../../config/auth';

  let busy = $state('');

  async function handleOAuth(provider: 'google' | 'apple') {
    busy = provider;
    await signInWithOAuth(provider);
    busy = '';
  }

  function label(provider: 'google' | 'apple'): string {
    return provider === 'google' ? $t('authGoogle') : $t('authApple');
  }
</script>

<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
  <button
    type="button"
    class="action-tile"
    disabled={!isOAuthEnabled('google')}
    onclick={() => handleOAuth('google')}
  >
    <div class="flex items-center gap-2 text-gold font-semibold text-xs mb-1">
      <span aria-hidden="true">G</span>
      <span>{$t('authGoogle')}</span>
    </div>
    {#if !isOAuthEnabled('google')}
      <span class="text-[11px] text-gray-500">{$t('authComingSoon')}</span>
    {/if}
  </button>

  <button
    type="button"
    class="action-tile"
    disabled={!isOAuthEnabled('apple')}
    onclick={() => handleOAuth('apple')}
  >
    <div class="flex items-center gap-2 text-gold font-semibold text-xs mb-1">
      <span aria-hidden="true"></span>
      <span>{$t('authApple')}</span>
    </div>
    {#if !isOAuthEnabled('apple')}
      <span class="text-[11px] text-gray-500">{$t('authComingSoon')}</span>
    {/if}
  </button>

  <button type="button" class="action-tile" disabled>
    <div class="flex items-center gap-2 text-gold font-semibold text-xs mb-1">
      <EditorialIcon name="link" size={20} />
      <span>{$t('authWeb3')}</span>
    </div>
    <span class="text-[11px] text-gray-500">{$t('authComingSoon')}</span>
  </button>
</div>
