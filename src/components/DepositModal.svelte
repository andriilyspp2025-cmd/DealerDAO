<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { modalStore } from '../stores/modalStore';
  import { authStore } from '../stores/authStore';
  import {
    ensureUserWallet,
    createDepositTransaction,
    createSandboxDeposit,
    buildOnramperUrl,
    isSandboxMode
  } from '../lib/api/wallet';
  import ModalCloseButton from './common/ModalCloseButton.svelte';
  import IconQrCode from './icons/IconQrCode.svelte';
  import IconShield from './icons/IconShield.svelte';
  import type { Wallet, Transaction } from '../types/wallet';

  let isOpen = $state(false);
  let activeTab = $state<'fiat' | 'crypto'>('fiat');
  let fiatAmount = $state(50);
  let paymentMethod = $state<'google_pay' | 'card'>('google_pay');
  let isProcessing = $state(false);
  let isLoading = $state(true);
  let showSandboxConfirm = $state(false);
  let successMessage = $state('');
  let errorMessage = $state('');

  // Wallet and transaction data from stores
  let wallet: Wallet | null = $state(null);
  let transactions: Transaction[] = $state([]);
  let balance = $state(0);

  // Subscribe to authStore
  authStore.subscribe((session) => {
    if (session) {
      loadWalletData(session.id);
    } else {
      wallet = null;
      transactions = [];
      balance = 0;
    }
  });

  // Subscribe to wallet store
  authStore.wallet.subscribe((w) => {
    wallet = w;
    isLoading = false;
  });

  // Subscribe to transactions store
  authStore.transactions.subscribe((t) => {
    transactions = t;
  });

  // Subscribe to balance store
  authStore.balance.subscribe((b) => {
    balance = b;
  });

  modalStore.subscribe((val) => {
    isOpen = val === 'deposit';
    if (isOpen) {
      const session = authStore.subscribe.get();
      if (session) loadWalletData(session.id);
    }
  });

  onDestroy(() => {
    successMessage = '';
    errorMessage = '';
  });

  function closeModal() {
    modalStore.close();
    showSandboxConfirm = false;
    errorMessage = '';
    successMessage = '';
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) closeModal();
  }

  async function loadWalletData(userId: string) {
    isLoading = true;
    try {
      await ensureUserWallet(userId);
    } catch (err) {
      console.error('Failed to load wallet:', err);
    } finally {
      isLoading = false;
    }
  }

  async function handleDeposit(e: SubmitEvent) {
    e.preventDefault();
    const session = authStore.subscribe.get();
    
    if (!session || !wallet) {
      errorMessage = 'Please log in to make a deposit';
      return;
    }

    if (fiatAmount < 10) {
      errorMessage = 'Minimum deposit is $10';
      return;
    }

    isProcessing = true;
    errorMessage = '';
    successMessage = '';

    try {
      if (isSandboxMode()) {
        // Sandbox mode - show confirmation
        showSandboxConfirm = true;
      } else {
        // Production mode - create transaction and open on-ramp
        const transaction = await createDepositTransaction(
          session.id,
          wallet.id,
          fiatAmount,
          paymentMethod
        );

        if (transaction) {
          const onRampUrl = buildOnramperUrl({
            walletAddress: wallet.wallet_address,
            amount: fiatAmount,
            currency: 'USD',
            crypto: 'USDT',
            network: wallet.network || 'polygon',
            customerId: session.id,
            paymentMethod
          });
          window.open(onRampUrl, '_blank');
          successMessage = 'Deposit initiated! Complete payment in the new tab.';
        } else {
          errorMessage = 'Failed to create deposit transaction';
        }
      }
    } catch (err) {
      console.error('Deposit failed:', err);
      errorMessage = 'Failed to process deposit. Please try again.';
    } finally {
      isProcessing = false;
    }
  }

  async function confirmSandboxDeposit() {
    const session = authStore.subscribe.get();
    if (!session || !wallet) {
      errorMessage = 'User not found';
      showSandboxConfirm = false;
      return;
    }

    isProcessing = true;
    errorMessage = '';

    try {
      const transaction = await createSandboxDeposit(
        session.id,
        wallet.id,
        fiatAmount
      );

      if (transaction) {
        showSandboxConfirm = false;
        successMessage = `Sandbox deposit of $${fiatAmount} completed! Balance updated.`;
        setTimeout(() => successMessage = '', 5000);
      } else {
        errorMessage = 'Failed to create sandbox deposit';
        showSandboxConfirm = false;
      }
    } catch (err) {
      console.error('Sandbox deposit failed:', err);
      errorMessage = 'Failed to process sandbox deposit';
      showSandboxConfirm = false;
    } finally {
      isProcessing = false;
    }
  }

  function cancelSandbox() {
    showSandboxConfirm = false;
  }

  async function copyWalletAddress() {
    if (!wallet) return;
    try {
      await navigator.clipboard.writeText(wallet.wallet_address);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }

  function formatWalletAddress(addr: string): string {
    if (!addr || addr.length < 10) return '';
    return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
  }

  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'completed': return { text: 'Completed', class: 'bg-green-500/20 text-green-400' };
      case 'pending': return { text: 'Pending', class: 'bg-yellow-500/20 text-yellow-400' };
      case 'failed': return { text: 'Failed', class: 'bg-red-500/20 text-red-400' };
      default: return { text: status, class: 'bg-gray-500/20 text-gray-400' };
    }
  }

  function formatCurrency(amount: number): string {
    return `$${amount.toFixed(2)}`;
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
    <div class="modal-box max-w-md">
      <ModalCloseButton onClose={closeModal} />

      <div class="modal-scroll space-y-4">
        <!-- Header with Balance -->
        <div class="text-center">
          <h2 class="text-xl font-bold text-white mb-1">Make a Deposit</h2>
          <p class="text-sm text-gray-400">Instant top-up with no hidden fees</p>
          
          {#if wallet}
            <div class="mt-3 p-3 bg-surface-elevated rounded-lg border border-border">
              <div class="flex items-center justify-between">
                <div>
                  <div class="text-xs text-gray-400">Current Balance</div>
                  <div class="text-lg font-bold text-gold">{formatCurrency(balance)} USDT</div>
                </div>
                <div class="text-right">
                  <div class="text-xs text-gray-400">Wallet</div>
                  <div class="text-xs font-mono text-gray-300">{formatWalletAddress(wallet.wallet_address)}</div>
                </div>
              </div>
            </div>
          {/if}
        </div>

        <!-- Tabs -->
        <div class="flex gap-1">
          <button
            type="button"
            class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all {activeTab === 'fiat' ? 'bg-gold text-black' : 'bg-surface-elevated text-gray-400 hover:bg-white/5'}"
            onclick={() => { activeTab = 'fiat'; showSandboxConfirm = false; }}
          >
            Fiat / Card
          </button>
          <button
            type="button"
            class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all {activeTab === 'crypto' ? 'bg-gold text-black' : 'bg-surface-elevated text-gray-400 hover:bg-white/5'}"
            onclick={() => { activeTab = 'crypto'; showSandboxConfirm = false; }}
          >
            Crypto (USDT)
          </button>
        </div>

        <!-- Fiat Tab -->
        {#if act
