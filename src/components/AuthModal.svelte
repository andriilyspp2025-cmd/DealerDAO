<script lang="ts">
  import { authStore, type PlayerSession } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import ModalCloseButton from './common/ModalCloseButton.svelte';
  import SignInView from './auth/SignInView.svelte';
  import SignUpView from './auth/SignUpView.svelte';
  import CheckEmailView from './auth/CheckEmailView.svelte';
  import DashboardView from './auth/DashboardView.svelte';

  let session = $state<PlayerSession | null>(null);
  let isOpen = $state(false);
  let view = $state<'signin' | 'signup' | 'check-email'>('signin');
  let confirmEmail = $state('');

  authStore.subscribe((value) => (session = value));
  modalStore.subscribe((val) => {
    isOpen = val === 'auth';
    if (!val) {
      view = 'signin';
      confirmEmail = '';
    }
  });

  function closeModal() {
    modalStore.close();
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) closeModal();
  }
</script>

{#if isOpen}
  <div
    class="modal-overlay"
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    onclick={handleBackdropClick}
    onkeydown={(e) => { if (e.key === 'Escape') closeModal(); }}
  >
    <div class="modal-box">
      <ModalCloseButton onClose={closeModal} />

      <div class="modal-scroll">
      {#if session}
        <DashboardView {session} />
      {:else if view === 'signup'}
        <SignUpView
          onBack={() => (view = 'signin')}
          onConfirmEmail={(email) => { confirmEmail = email; view = 'check-email'; }}
          onAuthenticated={() => closeModal()}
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
