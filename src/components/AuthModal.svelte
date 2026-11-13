<script lang="ts">
  import { session } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import ModalCloseButton from './common/ModalCloseButton.svelte';
  import SignInView from './auth/SignInView.svelte';
  import SignUpView from './auth/SignUpView.svelte';
  import CheckEmailView from './auth/CheckEmailView.svelte';
  import DashboardView from './auth/DashboardView.svelte';

  let view = $state<'signin' | 'signup' | 'check-email'>('signin');
  let confirmEmail = $state('');

  let currentSession = $derived($session);
  let modalType = $derived($modalStore);

  $effect(() => { if (modalType !== 'auth') { view = 'signin'; confirmEmail = ''; } });

  function closeModal() {
    modalStore.close();
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) closeModal();
  }

</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && modalType === 'auth') closeModal(); }} />

{#if modalType === 'auth'}
  <div class="modal-overlay" role="dialog" aria-modal="true" aria-label="Account" tabindex="-1" onclick={handleBackdropClick} onkeydown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); closeModal(); } }}>
    <div class="modal-box">
      <ModalCloseButton onClose={closeModal} />
      <div class="modal-scroll">
        {#if currentSession}
          <DashboardView session={currentSession} />
        {:else if view === 'signup'}
          <SignUpView
            onBack={() => (view = 'signin')}
            onConfirmEmail={(email) => { confirmEmail = email; view = 'check-email'; }}
            onAuthenticated={closeModal}
          />
        {:else if view === 'check-email'}
          <CheckEmailView email={confirmEmail} onBack={() => (view = 'signin')} />
        {:else}
          <SignInView onSignUp={() => (view = 'signup')} />
        {/if}
      </div>
    </div>
  </div>
{/if}
