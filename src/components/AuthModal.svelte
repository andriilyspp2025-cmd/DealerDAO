<script lang="ts">
  import { session, type PlayerSession } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import ModalCloseButton from './common/ModalCloseButton.svelte';
  import SignInView from './auth/SignInView.svelte';
  import SignUpView from './auth/SignUpView.svelte';
  import CheckEmailView from './auth/CheckEmailView.svelte';
  import DashboardView from './auth/DashboardView.svelte';

  let isOpen = $state(false);
  let view = $state<'signin' | 'signup' | 'check-email'>('signin');
  let confirmEmail = $state('');

  const currentSession = $session;
  const modalType = $modalStore;

  $effect(() => { isOpen = modalType === 'auth'; if (!isOpen) { view = 'signin'; confirmEmail = ''; } });

  function closeModal() {
    modalStore.close();
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) closeModal();
  }

  function setView(newView: typeof view) {
    view = newView;
  }
</script>

{#if isOpen}
  <div class="modal-overlay" onclick={handleBackdropClick}>
    <div class="modal-panel">
      <ModalCloseButton onClose={closeModal} />
      <div class="modal-scroll">
        {#if currentSession}
          <DashboardView {currentSession} />
        {:else if view === 'signup'}
          <SignUpView onBack={() => (view = 'signin')} onSuccess={() => { view = 'check-email'; }} />
        {:else if view === 'check-email'}
          <CheckEmailView email={confirmEmail} onBack={() => (view = 'signin')} />
        {:else}
          <SignInView
            onForgotPassword={() => (view = 'check-email')}
            onSuccess={(email) => { confirmEmail = email; view = 'check-email'; }}
          />
        {/if}
      </div>
    </div>
  </div>
{/if}
