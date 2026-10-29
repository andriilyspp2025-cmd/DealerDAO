<script lang="ts">
  import { authStore, type PlayerSession } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import ModalCloseButton from './common/ModalCloseButton.svelte';
  import GuestRegisterView from './auth/GuestRegisterView.svelte';
  import DashboardView from './auth/DashboardView.svelte';

  let session = $state<PlayerSession | null>(null);
  let isOpen = $state(false);

  authStore.subscribe(value => session = value);
  modalStore.subscribe(val => isOpen = val === 'auth');

  function closeModal() {
    modalStore.close();
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      closeModal();
    }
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

      {#if !session}
        <GuestRegisterView />
      {:else}
        <DashboardView {session} />
      {/if}
    </div>
  </div>
{/if}
