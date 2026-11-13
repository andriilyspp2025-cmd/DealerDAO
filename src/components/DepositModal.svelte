<script lang="ts">
  import { onDestroy } from 'svelte';
  import { modalStore } from '../stores/modalStore';
  import { session, wallet as walletStore, transactions as transactionsStore, balance as balanceStore, authStore } from '../stores/authStore';
  import { ensureUserWallet, createDepositTransaction, createSandboxDeposit, buildOnramperUrl, isSandboxMode } from '../lib/api/wallet';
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
  let wallet: Wallet | null = $state(null);
  let transactions: Transaction[] = $state([]);
  let balance = $state(0);

  let sessionUnsubscribe: () => void;
  let walletUnsubscribe: () => void;
  let transactionsUnsubscribe: () => void;
  let balanceUnsubscribe: () => void;
  let modalUnsubscribe: () => void;

  sessionUnsubscribe = session.subscribe((s) => {
    if (s) {
      loadWalletData(s.id);
    } else {
      wallet = null;
      transactions = [];
      balance = 0;
    }
  });

  walletUnsubscribe = walletStore.subscribe((w) => {
    wallet = w;
    isLoading = false;
  });

  transactionsUnsubscribe = transactionsStore.subscribe((t) => {
    transactions = t;
  });

  balanceUnsubscribe = balanceStore.subscribe((b) => {
    balance = b;
  });

  modalUnsubscribe = modalStore.subscribe((val) => {
    isOpen = val === 'deposit';
    if (isOpen) {
      const s = $authStore;
      if (s) loadWalletData(s.id);
    }
  });

  onDestroy(() => {
    sessionUnsubscribe?.();
    walletUnsubscribe?.();
    transactionsUnsubscribe?.();
    balanceUnsubscribe?.();
    modalUnsubscribe?.();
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
    const session = $authStore;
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
        showSandboxConfirm = true;
      } else {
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
    const session = $authStore;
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
        successMessage = 'Sandbox deposit of $' + fiatAmount + ' completed! Balance updated.';
        setTimeout(() => (successMessage = ''), 5000);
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
    return addr.slice(0, 6) + '...' + addr.slice(-4);
  }

  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case 'completed':
        return { text: 'Completed', class: 'bg-green-500/20 text-green-400' };
      case 'pending':
        return { text: 'Pending', class: 'bg-yellow-500/20 text-yellow-400' };
      case 'failed':
        return { text: 'Failed', class: 'bg-red-500/20 text-red-400' };
      default:
        return { text: status, class: 'bg-gray-500/20 text-gray-400' };
    }
  }

  function formatCurrency(amount: number): string {
    return '$' + amount.toFixed(2);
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

        <div class="flex gap-1">
          <button
            type="button"
            class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all {activeTab === 'fiat' ? 'bg-gold text-black' : 'bg-surface-elevated text-gray-400 hover:bg-white/5'}"
            onclick={() => {
              activeTab = 'fiat';
              showSandboxConfirm = false;
            }}
          >
            Fiat / Card
          </button>
          <button
            type="button"
            class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all {activeTab === 'crypto' ? 'bg-gold text-black' : 'bg-surface-elevated text-gray-400 hover:bg-white/5'}"
            onclick={() => {
              activeTab = 'crypto';
              showSandboxConfirm = false;
            }}
          >
            Crypto (USDT)
          </button>
        </div>

        {#if activeTab === 'fiat'}
          <form onsubmit={handleDeposit} class="space-y-4">
            <div>
              <label for="fiat-amount" class="block text-sm font-medium text-gray-300 mb-1">Amount (USD)</label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gold font-bold">$</span>
                <input
                  id="fiat-amount"
                  type="number"
                  min="10"
                  max="10000"
                  step="5"
                  bind:value={fiatAmount}
                  class="w-full pl-8 pr-3 py-2.5 bg-surface-elevated border border-border rounded-lg text-white font-semibold focus:outline-none focus:ring-2 focus:ring-gold/50"
                  placeholder="Enter amount"
                />
              </div>
              <p class="text-xs text-gray-400 mt-1">Minimum: $10</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-300 mb-1">Payment Method</label>
              <div class="flex gap-2">
                <button
                  type="button"
                  class="flex-1 py-2 px-3 rounded-lg text-sm transition-all {paymentMethod === 'google_pay' ? 'bg-gold/20 text-gold border border-gold' : 'bg-surface-elevated text-gray-400 border border-border'}"
                  onclick={() => (paymentMethod = 'google_pay')}
                >
                  Google Pay
                </button>
                <button
                  type="button"
                  class="flex-1 py-2 px-3 rounded-lg text-sm transition-all {paymentMethod === 'card' ? 'bg-gold/20 text-gold border border-gold' : 'bg-surface-elevated text-gray-400 border border-border'}"
                  onclick={() => (paymentMethod = 'card')}
                >
                  Card
                </button>
              </div>
            </div>

            {#if isSandboxMode()}
              <div class="p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
                <p class="text-sm text-yellow-400">
                  <strong>Sandbox Mode</strong> - No real payment. Click Deposit to test.
                </p>
              </div>
            {/if}

            <button
              type="submit"
              disabled={isProcessing || !wallet || isLoading}
              class="w-full py-3 bg-gold text-black font-bold rounded-lg transition-all hover:bg-gold/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? 'Processing...' : 'Deposit $' + fiatAmount}
            </button>

            {#if errorMessage}
              <div class="p-3 bg-red-500/10 rounded-lg border border-red-500/30">
                <p class="text-sm text-red-400">{errorMessage}</p>
              </div>
            {/if}

            {#if successMessage}
              <div class="p-3 bg-green-500/10 rounded-lg border border-green-500/30">
                <p class="text-sm text-green-400">{successMessage}</p>
              </div>
            {/if}

            <div class="p-3 bg-surface-elevated rounded-lg border border-border">
              <div class="flex items-start gap-2">
                <IconShield size={16} class="text-gold flex-shrink-0 mt-0.5" />
                <p class="text-xs text-gray-400">
                  <strong class="text-white">AML & custodial balance protection</strong><br />
                  Funds are credited after 12 network confirmations.
                </p>
              </div>
            </div>
          </form>

          {#if showSandboxConfirm}
            <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div class="bg-surface-elevated rounded-xl border border-border p-6 max-w-sm w-full">
                <h3 class="text-lg font-bold text-white mb-3">Confirm Sandbox Payment</h3>
                <p class="text-sm text-gray-400 mb-4">
                  This will create a test deposit of <strong class="text-gold">${formatCurrency(fiatAmount)}</strong> USDT.<br />
                  No real payment will be processed.
                </p>
                <div class="flex gap-3">
                  <button
                    type="button"
                    onclick={cancelSandbox}
                    class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold bg-gray-600 text-white hover:bg-gray-500 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onclick={confirmSandboxDeposit}
                    disabled={isProcessing}
                    class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold bg-gold text-black hover:bg-gold/90 disabled:opacity-50 transition-colors"
                  >
                    {isProcessing ? 'Processing...' : 'Confirm Payment'}
                  </button>
                </div>
              </div>
            </div>
          {/if}
        {:else}
          <div class="space-y-4">
            {#if isLoading}
              <div class="panel-dark text-center p-8">
                <p class="text-gray-400">Loading wallet...</p>
              </div>
            {:else if !wallet}
              <div class="panel-dark text-center p-8">
                <p class="text-gray-400">Please log in to view your deposit address</p>
              </div>
            {:else}
              <div class="panel-dark text-center space-y-3">
                <div class="w-48 h-48 mx-auto bg-white/5 rounded-lg flex items-center justify-center">
                  <IconQrCode size={64} />
                </div>
                <div>
                  <label class="text-xs text-gray-400 block mb-1">USDT Deposit Address ({wallet.network || 'Polygon'})</label>
                  <div class="flex gap-2">
                    <input
                      type="text"
                      value={wallet.wallet_address}
                      readonly
                      class="input-base text-xs font-mono select-all text-center flex-1"
                    />
                    <button type="button" class="btn-secondary text-xs px-3" onclick={copyWalletAddress}>
                      Copy
                    </button>
                  </div>
                </div>
              </div>
              <div class="panel-dark text-xs text-gray-400">
                <div class="flex items-center gap-2 text-gold font-semibold">
                  <IconShield size={16} />
                  <span>Network: {wallet.network || 'Polygon'}</span>
                </div>
                <p class="mt-1">Send USDT tokens to this address. Funds credited after 12 confirmations.</p>
              </div>
            {/if}
          </div>
        {/if}

        {#if transactions.length > 0}
          <div class="space-y-2">
            <h3 class="text-sm font-semibold text-gray-300">Recent Transactions</h3>
            <div class="space-y-2">
              {#each transactions.slice(0, 5) as tx (tx.id)}
                <div class="panel-dark p-3 flex items-center justify-between">
                  <div class="flex-1 min-w-0">
                    <div class="text-xs font-medium text-white truncate">
                      {tx.payment_method === 'crypto' ? 'Crypto Deposit' : tx.payment_method === 'google_pay' ? 'Google Pay' : tx.payment_method === 'card' ? 'Card' : 'Deposit'}
                    </div>
                    <div class="text-xs text-gray-400">{formatDate(tx.created_at)}</div>
                  </div>
                  <div class="text-right">
                    <div class="text-sm font-semibold text-gold">{formatCurrency(tx.fiat_amount)}</div>
                    <span class="text-xs px-2 py-0.5 rounded-full {getStatusBadge(tx.status).class}">
                      {getStatusBadge(tx.status).text}
                    </span>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}


<style>
  .panel-dark { background-color: rgba(0, 0, 0, 0.2); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 8px; }
</style>
