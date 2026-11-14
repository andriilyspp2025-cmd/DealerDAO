<script lang="ts">
  import { playerText, playerErrorMessage } from "../i18n/player";
  import { currentLang } from "../stores/langStore";
  import { untrack } from "svelte";
  import { modalStore } from "../stores/modalStore";
  import { session, wallet, transactions, balance } from "../stores/authStore";
  import {
    createSandboxDeposit,
    isSandboxMode,
    buildOnramperUrl,
    verifyOnchainDeposit,
  } from "../lib/api/wallet";
  import { refreshWalletData } from "../lib/api/auth";
  import { get } from "svelte/store";
  import { getSupabase } from "../lib/supabase";
  import ModalCloseButton from "./common/ModalCloseButton.svelte";
  import WithdrawalPanel from "./WithdrawalPanel.svelte";
  let walletMode = $state<"deposit" | "withdraw">("deposit");
  import IconShield from "./icons/IconShield.svelte";

  let checkoutUrl = $state("");
  let checkoutId = $state("");
  let checkoutOwner = $state("");
  $effect(() => {
    if (
      modalType !== "deposit" ||
      (checkoutOwner && currentSession?.id !== checkoutOwner)
    ) {
      checkoutUrl = "";
      checkoutId = "";
      checkoutOwner = "";
    }
  });
  let checkoutFrame = $state<HTMLIFrameElement>();
  let txHash = $state("");
  let qrSvg = $state("");
  $effect(() => {
    const address = currentWallet?.wallet_address;
    let cancelled = false;
    qrSvg = "";
    if (address)
      void import("qrcode")
        .then(({ default: QRCode }) =>
          QRCode.toString(address, { type: "svg", margin: 2 }),
        )
        .then((svg) => {
          if (!cancelled) qrSvg = svg;
        })
        .catch(() => {
          if (!cancelled) qrSvg = "";
        });
    else qrSvg = "";
    return () => {
      cancelled = true;
    };
  });
  $effect(() => {
    if (modalType !== "deposit" || !checkoutId || !currentSession) return;
    const poll = setInterval(() => {
      void refreshCheckout();
    }, 5000);
    return () => clearInterval(poll);
  });
  $effect(() => {
    const tx = currentTransactions.find((tx) => tx.id === checkoutId);
    if (tx?.status === "completed") {
      successMessage = "Deposit completed! Your balance has been updated.";
      checkoutUrl = "";
      checkoutId = "";
    }
    if (tx?.status === "failed") {
      errorMessage = "Payment failed. Please try again.";
      checkoutUrl = "";
      checkoutId = "";
    }
  });
  async function refreshCheckout() {
    const id = currentSession?.id;
    const pendingId = checkoutId;
    if (!id || !pendingId) return;
    try {
      const { data } = await getSupabase()
        .from("transactions")
        .select("*")
        .eq("id", pendingId)
        .eq("user_id", id)
        .maybeSingle();
      if (currentSession?.id !== id || checkoutId !== pendingId) return;
      if (data?.status === "completed") {
        await refreshWalletData(id, true);
        successMessage = "Deposit completed! Your balance has been updated.";
        checkoutUrl = "";
        checkoutId = "";
      } else if (data?.status === "failed") {
        errorMessage = "Payment failed. Please try again.";
        checkoutUrl = "";
        checkoutId = "";
      }
    } catch {
      /* Retry polling; a network error is not a payment failure. */
    }
  }
  function handleGatewayMessage(event: MessageEvent) {
    if (
      !checkoutUrl ||
      event.origin !== "https://buy.onramper.com" ||
      event.source !== checkoutFrame?.contentWindow
    )
      return;
    // UI messages are hints only: never credit based on iframe status/amounts.
    void refreshCheckout();
  }
  async function verifyCrypto() {
    if (isProcessing || !/^0x[0-9a-fA-F]{64}$/.test(txHash)) return;
    isProcessing = true;
    errorMessage = "";
    successMessage = "";
    try {
      const id = currentSession?.id;
      const result = await verifyOnchainDeposit(txHash);
      await refreshWalletData(id, true);
      if (currentSession?.id === id)
        successMessage = result.credited
          ? `Deposit verified! $${Number(result.amount).toFixed(2)} credited.`
          : "This transfer has already been credited.";
    } catch (error) {
      errorMessage = playerErrorMessage(error);
    } finally {
      isProcessing = false;
    }
  }

  let activeTab = $state<"fiat" | "crypto">("fiat");
  let fiatAmount = $state(50);
  let paymentMethod = $state<"google_pay" | "card">("google_pay");
  let isProcessing = $state(false);
  let showSandboxConfirm = $state(false);
  let successMessage = $state("");
  let errorMessage = $state("");

  let currentSession = $derived($session);
  let currentWallet = $derived($wallet);
  let currentTransactions = $derived($transactions);
  let currentBalance = $derived($balance);
  let modalType = $derived($modalStore);

  let isWalletLoading = $state(false);
  let copied = $state(false);
  let validAmount = $derived(
    Number.isFinite(fiatAmount) && fiatAmount >= 10 && fiatAmount <= 10000,
  );

  $effect(() => {
    if (modalType === "deposit" && currentSession) {
      untrack(() => {
        void ensureWalletLoaded();
      });
    }
  });

  function formatWalletAddress(addr: string): string {
    if (!addr || addr.length < 10) return "";
    return addr.slice(0, 6) + "..." + addr.slice(-4);
  }

  function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString(
      $currentLang === "uk" ? "uk-UA" : "en-US",
      { month: "short", day: "numeric" },
    );
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case "completed":
        return { text: "Completed", class: "bg-green-500/20 text-green-400" };
      case "processing":
        return {
          text: "Processing",
          class: "bg-yellow-500/20 text-yellow-400",
        };
      case "pending":
        return { text: "Pending", class: "bg-yellow-500/20 text-yellow-400" };
      case "failed":
        return { text: "Failed", class: "bg-red-500/20 text-red-400" };
      default:
        return { text: status, class: "bg-gray-500/20 text-gray-400" };
    }
  }

  function formatCurrency(amount: number): string {
    return "$" + Number(amount).toFixed(2);
  }

  async function copyWalletAddress(): Promise<void> {
    if (!currentWallet?.wallet_address) return;
    try {
      await navigator.clipboard.writeText(currentWallet.wallet_address);
      copied = true;
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  }

  function closeModal() {
    modalStore.close();
    showSandboxConfirm = false;
    checkoutUrl = "";
    checkoutId = "";
    copied = false;
    successMessage = "";
    errorMessage = "";
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) closeModal();
  }

  async function ensureWalletLoaded(): Promise<string | null> {
    const userId = currentSession?.id;
    if (!userId) return null;
    if (currentWallet?.id && currentWallet.user_id === userId)
      return currentWallet.id;
    isWalletLoading = true;
    try {
      await refreshWalletData(userId);
      return get(session)?.id === userId ? (get(wallet)?.id ?? null) : null;
    } catch (err) {
      errorMessage = "Failed to load your wallet. Please try again.";
      return null;
    } finally {
      isWalletLoading = false;
    }
  }

  async function handleDeposit(): Promise<void> {
    if (isProcessing || !validAmount) return;
    isProcessing = true;
    errorMessage = "";
    successMessage = "";
    try {
      const userId = currentSession?.id;
      if (!userId) {
        modalStore.close();
        modalStore.open("auth");
        return;
      }
      const walletId = await ensureWalletLoaded();
      if (!walletId) {
        errorMessage = "Failed to initialize your wallet. Please try again.";
        isProcessing = false;
        return;
      }
      if (isSandboxMode()) {
        showSandboxConfirm = true;
      } else {
        const w = get(wallet);
        if (!w?.is_hd_derived) {
          errorMessage = "Wallet not found. Please try again.";
          isProcessing = false;
          return;
        }
        const { data: pending, error } = await getSupabase()
          .from("transactions")
          .insert({
            wallet_id: w.id,
            user_id: userId,
            type: "deposit",
            provider: "onramper",
            payment_method: paymentMethod,
            fiat_amount: fiatAmount,
            fiat_currency: "USD",
            crypto_amount: fiatAmount,
            crypto_currency: "USDT",
            network: "polygon",
            status: "pending",
          })
          .select("*")
          .single();
        if (error || !pending)
          throw error || new Error("Checkout initialization failed");
        if (get(session)?.id !== userId || get(modalStore) !== "deposit")
          return;
        checkoutOwner = userId;
        checkoutId = pending.id;
        checkoutUrl = buildOnramperUrl({
          walletAddress: w.wallet_address,
          amount: fiatAmount,
          transactionId: pending.id,
          paymentMethod,
        });
      }
    } catch (err) {
      errorMessage = "Failed to initiate deposit. Please try again.";
      console.error("Deposit error:", err);
    } finally {
      isProcessing = false;
    }
  }

  async function confirmSandboxDeposit(): Promise<void> {
    if (isProcessing || !currentSession || !validAmount) return;
    const amount = fiatAmount;
    isProcessing = true;
    showSandboxConfirm = false;
    try {
      const userId = currentSession.id;
      const walletId = await ensureWalletLoaded();
      if (!walletId) {
        errorMessage = "Failed to initialize your wallet. Please try again.";
        isProcessing = false;
        return;
      }
      await createSandboxDeposit({
        userId,
        walletId,
        fiatAmount: amount,
        cryptoAmount: amount,
      });
      try {
        await refreshWalletData(userId, true);
      } catch {
        successMessage =
          "Sandbox deposit completed. Balance refresh is delayed; reopen this window to refresh.";
        return;
      }
      if (get(session)?.id !== userId) return;
      successMessage =
        "Sandbox deposit completed! $" +
        amount.toFixed(2) +
        " USDT credited. New balance: $" +
        Number(get(wallet)?.balance_usdt ?? 0).toFixed(2);
    } catch (err) {
      errorMessage = "Sandbox deposit failed. Please try again.";
      console.error("Sandbox deposit error:", err);
    } finally {
      isProcessing = false;
    }
  }

  function cancelSandbox() {
    showSandboxConfirm = false;
  }
  function setView(tab: typeof activeTab) {
    activeTab = tab;
    showSandboxConfirm = false;
    errorMessage = "";
    successMessage = "";
  }
</script>

<svelte:window
  onmessage={handleGatewayMessage}
  onkeydown={(e) => {
    if (e.key === "Escape" && modalType === "deposit") closeModal();
  }}
/>

{#if modalType === "deposit"}
  <div
    data-i18n-ignore
    class="modal-overlay"
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    onclick={handleBackdropClick}
    onkeydown={(e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeModal();
      }
    }}
  >
    <div class="modal-box max-w-md">
      <ModalCloseButton onClose={closeModal} />
      <div class="modal-scroll space-y-4">
        <div class="text-center">
          <h2 class="text-xl font-bold text-white mb-1">
            {$playerText(
              walletMode === "withdraw" ? "Withdraw funds" : "Make a Deposit",
            )}
          </h2>
          <p class="text-sm text-gray-400">
            {$playerText(
              walletMode === "withdraw"
                ? "Send USDT securely on Polygon"
                : "Instant top-up with no hidden fees",
            )}
          </p>
          {#if currentWallet}
            <div
              class="mt-3 p-3 bg-surface-elevated rounded-lg border border-border"
            >
              <div class="flex items-center justify-between">
                <div>
                  <div class="text-xs text-gray-400">
                    {$playerText("Current Balance")}
                  </div>
                  <div class="text-lg font-bold text-gold">
                    {$playerText(formatCurrency(currentBalance))}
                    {$playerText("USDT")}
                  </div>
                </div>
                <div class="text-right">
                  <div class="text-xs text-gray-400">
                    {$playerText("Wallet")}
                  </div>
                  <div class="text-xs font-mono text-gray-300">
                    {$playerText(
                      formatWalletAddress(currentWallet.wallet_address),
                    )}
                  </div>
                </div>
              </div>
            </div>
          {/if}
        </div>
        <div class="flex gap-2" aria-label={$playerText("Wallet mode")}>
          <button
            type="button"
            class="btn-secondary flex-1"
            aria-pressed={walletMode === "deposit"}
            onclick={() => (walletMode = "deposit")}
            >{$playerText("Deposit")}</button
          >
          <button
            type="button"
            class="btn-secondary flex-1"
            aria-pressed={walletMode === "withdraw"}
            onclick={() => (walletMode = "withdraw")}
            >{$playerText("Withdraw")}</button
          >
        </div>
        {#if walletMode === "withdraw"}<WithdrawalPanel />{:else}
          <div class="flex gap-1">
            <button
              type="button"
              class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all {activeTab ===
              'fiat'
                ? 'bg-gold text-black'
                : 'bg-surface-elevated text-gray-400 hover:bg-white/5'}"
              onclick={() => setView("fiat")}
              >{$playerText("Fiat / Card")}</button
            >
            <button
              type="button"
              class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all {activeTab ===
              'crypto'
                ? 'bg-gold text-black'
                : 'bg-surface-elevated text-gray-400 hover:bg-white/5'}"
              onclick={() => setView("crypto")}
              >{$playerText("Crypto (USDT)")}</button
            >
          </div>
          {#if activeTab === "fiat"}
            {#if checkoutUrl}
              <iframe
                bind:this={checkoutFrame}
                title={$playerText("Secure Onramper checkout")}
                src={checkoutUrl}
                class="w-full h-[620px] rounded-lg border border-border"
                allow="payment; camera; clipboard-write"
                referrerpolicy="strict-origin-when-cross-origin"
              ></iframe>
              <a
                class="btn-secondary text-xs"
                href={checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                >{$playerText("Open in secure popup")}</a
              >
              <p class="text-xs text-gray-400">
                {$playerText(
                  "Waiting for your payment and Polygon confirmation.",
                )}
              </p>
            {/if}
            <form
              onsubmit={(e) => {
                e.preventDefault();
                handleDeposit();
              }}
              class="space-y-4"
            >
              <div>
                <label
                  for="fiat-amount"
                  class="block text-sm font-medium text-gray-300 mb-1"
                  >{$playerText("Amount (USD)")}</label
                >
                <div class="relative">
                  <span
                    class="absolute left-3 top-1/2 -translate-y-1/2 text-gold font-bold"
                    >$</span
                  >
                  <input
                    id="fiat-amount"
                    type="number"
                    min="10"
                    max="10000"
                    step="5"
                    bind:value={fiatAmount}
                    class="w-full pl-8 pr-3 py-2.5 bg-surface-elevated border border-border rounded-lg text-white font-semibold focus:outline-none focus:ring-2 focus:ring-gold/50"
                    placeholder={$playerText("Enter amount")}
                  />
                </div>
                <p class="text-xs text-gray-400 mt-1">
                  {$playerText("Minimum: $10")}
                </p>
              </div>
              <div>
                <span class="block text-sm font-medium text-gray-300 mb-1"
                  >{$playerText("Payment Method")}</span
                >
                <div class="flex gap-2">
                  <button
                    type="button"
                    class="flex-1 py-2 px-3 rounded-lg text-sm transition-all {paymentMethod ===
                    'google_pay'
                      ? 'bg-gold/20 text-gold border border-gold'
                      : 'bg-surface-elevated text-gray-400 border border-border'}"
                    onclick={() => (paymentMethod = "google_pay")}
                    >{$playerText("Google Pay")}</button
                  >
                  <button
                    type="button"
                    class="flex-1 py-2 px-3 rounded-lg text-sm transition-all {paymentMethod ===
                    'card'
                      ? 'bg-gold/20 text-gold border border-gold'
                      : 'bg-surface-elevated text-gray-400 border border-border'}"
                    onclick={() => (paymentMethod = "card")}
                    >{$playerText("Card")}</button
                  >
                </div>
              </div>
              {#if isSandboxMode()}
                <div
                  class="p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/30"
                >
                  <p class="text-sm text-yellow-400">
                    <strong>{$playerText("Sandbox Mode")}</strong>
                    {$playerText("- No real payment. Click Deposit to test.")}
                  </p>
                </div>
              {/if}
              <button
                type="submit"
                disabled={isProcessing || !validAmount || !!checkoutUrl}
                class="w-full py-3 bg-gold text-black font-bold rounded-lg transition-all hover:bg-gold/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {$playerText(
                  isProcessing ? "Processing..." : "Deposit $" + fiatAmount,
                )}
              </button>
              <div
                class="p-3 bg-surface-elevated rounded-lg border border-border"
              >
                <div class="flex items-start gap-2">
                  <IconShield
                    size={16}
                    class="text-gold flex-shrink-0 mt-0.5"
                  />
                  <p class="text-xs text-gray-400">
                    <strong class="text-white"
                      >{$playerText(
                        "AML & custodial balance protection",
                      )}</strong
                    ><br />{$playerText(
                      "Funds are credited after 12 network confirmations.",
                    )}
                  </p>
                </div>
              </div>
            </form>
            {#if showSandboxConfirm}
              <div
                class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
              >
                <div
                  class="bg-surface-elevated rounded-xl border border-border p-6 max-w-sm w-full"
                >
                  <h3 class="text-lg font-bold text-white mb-3">
                    {$playerText("Confirm Sandbox Payment")}
                  </h3>
                  <p class="text-sm text-gray-400 mb-4">
                    {$playerText("This will create a test deposit of")}
                    <strong class="text-gold"
                      >{$playerText(formatCurrency(fiatAmount))}</strong
                    >
                    {$playerText("USDT.")}<br />{$playerText(
                      "No real payment will be processed.",
                    )}
                  </p>
                  <div class="flex gap-3">
                    <button
                      type="button"
                      onclick={cancelSandbox}
                      class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold bg-gray-600 text-white hover:bg-gray-500 transition-colors"
                      >{$playerText("Cancel")}</button
                    >
                    <button
                      type="button"
                      onclick={confirmSandboxDeposit}
                      disabled={isProcessing}
                      class="flex-1 py-2 px-4 rounded-lg text-sm font-semibold bg-gold text-black hover:bg-gold/90 disabled:opacity-50 transition-colors"
                      >{$playerText(
                        isProcessing ? "Processing..." : "Confirm Payment",
                      )}</button
                    >
                  </div>
                </div>
              </div>
            {/if}
          {:else}
            <div class="space-y-4">
              {#if !currentSession}
                <div class="text-center p-8">
                  <button
                    type="button"
                    class="btn-gold"
                    onclick={() => {
                      modalStore.close();
                      modalStore.open("auth");
                    }}>{$playerText("Sign In / Register")}</button
                  >
                  <p class="text-sm text-gray-400 mt-4">
                    {$playerText("Please sign in to view your deposit address")}
                  </p>
                </div>
              {:else if !currentWallet}
                <div class="text-center p-8">
                  <button
                    type="button"
                    class="btn-gold"
                    onclick={async () => {
                      if (!isWalletLoading) await ensureWalletLoaded();
                    }}
                    disabled={isWalletLoading}
                  >
                    {$playerText(
                      isWalletLoading ? "Loading..." : "Load Wallet",
                    )}
                  </button>
                  <p class="text-sm text-gray-400 mt-4">
                    {$playerText("Loading your Polygon USDT wallet...")}
                  </p>
                </div>
              {:else}
                {#if !currentWallet.is_hd_derived}<p
                    class="text-xs text-yellow-400"
                  >
                    {$playerText(
                      "Wallet setup is incomplete. Do not send funds until your deposit wallet is ready.",
                    )}
                  </p>{/if}
                <div class="text-center space-y-3">
                  <div
                    class="w-48 h-48 mx-auto bg-white rounded-lg p-2"
                    aria-label={$playerText("Deposit address QR code")}
                  >
                    {@html qrSvg}
                  </div>
                  <div>
                    <label
                      for="crypto-deposit-address"
                      class="text-xs text-gray-400 block mb-1"
                      >{$playerText("USDT Deposit Address (")}{$playerText(
                        currentWallet.network || "Polygon",
                      )})</label
                    >
                    <div class="flex gap-2">
                      <input
                        id="crypto-deposit-address"
                        type="text"
                        value={currentWallet.wallet_address}
                        readonly
                        class="input-base text-xs font-mono select-all text-center flex-1"
                      />
                      <button
                        type="button"
                        class="btn-secondary text-xs px-3"
                        onclick={copyWalletAddress}
                        >{$playerText(copied ? "Copied!" : "Copy")}</button
                      >
                    </div>
                  </div>
                </div>
                <div class="text-xs text-gray-400 text-center">
                  <div
                    class="flex items-center gap-2 text-gold font-semibold justify-center"
                  >
                    <IconShield size={16} /><span
                      >{$playerText("Network:")}
                      {$playerText(currentWallet.network || "Polygon")}</span
                    >
                  </div>
                  <p class="mt-1">
                    {$playerText(
                      "Send Polygon USDT or native USDC to this address. Funds credited after 12 confirmations.",
                    )}
                  </p>
                </div>
                <label for="polygon-tx" class="block text-xs text-gray-400"
                  >{$playerText(
                    "Paste Polygon TX Hash to credit instantly",
                  )}</label
                >
                <input
                  id="polygon-tx"
                  class="input-base text-xs font-mono"
                  bind:value={txHash}
                  placeholder={$playerText("0x…")}
                />
                <button
                  type="button"
                  class="btn-gold w-full"
                  disabled={isProcessing ||
                    !currentWallet.is_hd_derived ||
                    !/^0x[0-9a-fA-F]{64}$/.test(txHash)}
                  onclick={verifyCrypto}
                  >{$playerText(
                    isProcessing ? "Verifying…" : "Verify On-Chain Deposit",
                  )}</button
                >
              {/if}
            </div>
          {/if}
          {#if errorMessage}
            <div class="p-3 bg-red-500/10 rounded-lg border border-red-500/30">
              <p class="text-sm text-red-400">{$playerText(errorMessage)}</p>
            </div>
          {/if}
          {#if successMessage}
            <div
              class="p-3 bg-green-500/10 rounded-lg border border-green-500/30"
            >
              <p class="text-sm text-green-400">
                {$playerText(successMessage)}
              </p>
            </div>
          {/if}
        {/if}
        {#if currentTransactions.length > 0}
          <div class="space-y-2">
            <h3 class="text-sm font-semibold text-gray-300">
              {$playerText("Recent Transactions")}
            </h3>
            <div class="space-y-2">
              {#each currentTransactions.slice(0, 5) as tx (tx.id)}
                <div class="panel-dark p-3 flex items-center justify-between">
                  <div class="flex-1 min-w-0">
                    <div class="text-xs font-medium text-white truncate">
                      {$playerText(
                        tx.game_round_id
                          ? Number(tx.crypto_amount) === 0
                            ? "Game Push"
                            : ["deposit", "win", "payout"].includes(tx.type)
                              ? "Game Win"
                              : "Game Loss"
                          : tx.type === "tournament_buyin"
                            ? "Tournament Buy-In"
                            : tx.type === "tournament_prize"
                              ? "Tournament Prize"
                              : tx.type === "withdrawal"
                                ? "Crypto Withdrawal"
                                : tx.payment_method === "crypto"
                                  ? "Crypto Deposit"
                                  : tx.payment_method === "google_pay"
                                    ? "Google Pay"
                                    : "Card",
                      )}
                    </div>
                    <div class="text-xs text-gray-400">
                      {$playerText(formatDate(tx.created_at))}
                    </div>
                  </div>
                  <div class="text-right">
                    <div class="text-sm font-semibold text-gold">
                      {$playerText(formatCurrency(tx.fiat_amount))}
                    </div>
                    <span
                      class="text-xs px-2 py-0.5 rounded-full {getStatusBadge(
                        tx.status,
                      ).class}"
                      >{$playerText(getStatusBadge(tx.status).text)}</span
                    >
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
  .panel-dark {
    background-color: rgba(0, 0, 0, 0.2);
    border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius: 8px;
  }
</style>
