<script lang="ts">
  import { wallet } from '../stores/authStore';
  let copied = $state('');
  let error = $state('');
  const money = (amount: number | undefined) => '$' + Number(amount ?? 0).toFixed(2) + ' USDT';
  async function copy(address: string, label: string) {
    try { await navigator.clipboard.writeText(address); copied = label; error = ''; }
    catch { error = 'Could not copy. Select the address to copy it manually.'; }
  }
</script>

{#if $wallet}
  <section aria-label="Dual-wallet vault status" class="space-y-3 rounded-xl border border-gold/25 bg-black/20 p-4">
    <div class="flex items-center justify-between gap-2">
      <h3 class="text-sm font-bold text-white">Your isolated vaults</h3>
      {#if $wallet.derivation_index != null}<span class="text-[10px] text-gray-400">Index #{$wallet.derivation_index}</span>{/if}
    </div>
    {#each [
      { label: 'Wallet #1 · Active balance', address: $wallet.wallet_address, amount: $wallet.balance_usdt, account: 0 },
      { label: 'Wallet #2 · Isolated loss vault', address: $wallet.loss_wallet_address, amount: $wallet.loss_pool_usdt, account: 1 }
    ] as vault}
      <div class="rounded-lg border border-border bg-surface-elevated p-3 space-y-2">
        <div class="flex flex-wrap justify-between gap-2 text-xs"><span class="text-gray-300">{vault.label}</span><strong class="text-gold">{money(vault.amount)}</strong></div>
        {#if vault.address}
          <div class="flex items-center gap-2">
            <code class="min-w-0 flex-1 break-all text-[10px] text-gray-400 select-all">{vault.address}</code>
            <button type="button" class="text-xs text-gold shrink-0" aria-label={'Copy ' + vault.label} onclick={() => copy(vault.address, vault.label)}>{copied === vault.label ? 'Copied!' : 'Copy'}</button>
          </div>
        {:else}<p class="text-xs text-gray-400">Dual vault migration pending.</p>{/if}
        {#if $wallet.derivation_index != null}<p class="text-[10px] text-gray-500 font-mono">m/44'/60'/{vault.account}'/0/{$wallet.derivation_index}</p>{/if}
      </div>
    {/each}
    <p class="text-[11px] text-gray-400 leading-relaxed">Losses stay in your own Wallet #2 and fund your next wins first. Only the remaining profit comes from the house. Logical vault isolation supports separate accounting; addresses are placeholders until HD custody is connected.</p>
    <dl class="grid grid-cols-2 gap-3 text-[11px]">
      <div><dt class="text-gray-400">On-chain settled</dt><dd class="text-gray-200">{money($wallet.onchain_settled_usdt)}</dd></div>
      <div><dt class="text-gray-400">Unsettled book delta</dt><dd class="text-gray-200">{money($wallet.unsettled_delta_usdt)}</dd></div>
    </dl>
    {#if error}<p role="status" class="text-xs text-red-400">{error}</p>{/if}
  </section>
{/if}
