<script lang="ts">
  import { modalStore } from '../stores/modalStore';
  import { currentLang } from '../stores/langStore';

  let authModule = $state<Promise<typeof import('./AuthModal.svelte')>>();
  let depositModule = $state<Promise<typeof import('./DepositModal.svelte')>>();
  const loadError = $derived($currentLang === 'uk'
    ? 'Не вдалося завантажити вікно. Закрийте його й спробуйте ще раз.'
    : 'The dialog could not load. Close it and try again.');

  $effect(() => {
    if ($modalStore === 'auth' && !authModule) authModule = import('./AuthModal.svelte');
    if ($modalStore === 'deposit' && !depositModule) depositModule = import('./DepositModal.svelte');
  });

  function closeFailedDialog() {
    if ($modalStore === 'auth') authModule = undefined;
    if ($modalStore === 'deposit') depositModule = undefined;
    modalStore.close();
  }
</script>

{#snippet errorMessage()}
  <div class="fixed bottom-4 right-4 z-50 max-w-xs rounded-lg border border-border bg-surface p-4">
    <p role="alert">{loadError}</p>
    <button type="button" class="btn-secondary mt-2" onclick={closeFailedDialog}>
      {$currentLang === 'uk' ? 'Закрити' : 'Close'}
    </button>
  </div>
{/snippet}

{#if authModule}
  {#await authModule then { default: AuthModal }}
    <AuthModal />
  {:catch}
    {#if $modalStore === 'auth'}{@render errorMessage()}{/if}
  {/await}
{/if}

{#if depositModule}
  {#await depositModule then { default: DepositModal }}
    <DepositModal />
  {:catch}
    {#if $modalStore === 'deposit'}{@render errorMessage()}{/if}
  {/await}
{/if}
