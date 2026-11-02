<script lang="ts">
  import { modalStore } from '../stores/modalStore';
  import ModalCloseButton from './common/ModalCloseButton.svelte';
  import DepositHeader from './deposit/DepositHeader.svelte';
  import DepositTabNav from './deposit/DepositTabNav.svelte';
  import FiatDepositForm from './deposit/FiatDepositForm.svelte';
  import CryptoDepositPanel from './deposit/CryptoDepositPanel.svelte';

  let isOpen = $state(false);
  let activeTab = $state<'fiat' | 'crypto'>('fiat');

  modalStore.subscribe(val => isOpen = val === 'deposit');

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

      <div class="modal-scroll space-y-6">
        <DepositHeader />
        <DepositTabNav bind:activeTab />

        {#if activeTab === 'fiat'}
          <FiatDepositForm />
        {:else}
          <CryptoDepositPanel />
        {/if}
      </div>
    </div>
  </div>
{/if}
