<script lang="ts">
  import { MIN_WAGER_USDT, COIN_FLIP_CHIPS } from '../lib/limits';
  import { untrack } from 'svelte';
  import { get } from 'svelte/store';
  import { session, balance } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import { getCoinFlipCommitment, playCoinFlip, verifyCoinFlip } from '../lib/api/wallet';
  import { refreshWalletData } from '../lib/api/auth';
  import type { CoinSide, CoinFlipResult } from '../types/wallet';

  let choice = $state<CoinSide>('heads');
  let betAmount = $state(10);
  let busy = $state(false);
  let loadingCommitment = $state(false);
  let commitment = $state('');
  let result = $state<CoinFlipResult | null>(null);
  let error = $state('');
  let notice = $state('');
  let proof = $state<'verified' | 'failed' | 'unavailable' | null>(null);
  let userId = $derived($session?.id);
  let validBet = $derived(Number.isFinite(betAmount) && betAmount >= MIN_WAGER_USDT && Math.abs(betAmount * 100 - Math.round(betAmount * 100)) < 1e-7);
  const money = (value: number) => '$' + Number(value).toFixed(2);

  $effect(() => {
    const id = userId;
    untrack(() => { commitment = ''; result = null; proof = null; error = ''; notice = ''; });
    if (id) untrack(() => { void loadCommitment(id); });
  });

  async function loadCommitment(id = userId) {
    if (!id) return;
    loadingCommitment = true;
    try {
      const hash = await getCoinFlipCommitment();
      if (get(session)?.id === id) commitment = hash;
    } catch (err) {
      if (get(session)?.id === id) error = err instanceof Error ? err.message : 'Could not load the server commitment.';
    } finally { loadingCommitment = false; }
  }

  async function flip() {
    if (busy || !validBet || !commitment || !userId) return;
    const id = userId;
    const hash = commitment;
    const amount = betAmount;
    const selected = choice;
    busy = true; error = ''; notice = ''; result = null; proof = null;
    try {
      const [round] = await Promise.all([playCoinFlip(amount, selected, hash), new Promise(resolve => setTimeout(resolve, 700))]);
      if (get(session)?.id !== id) return;
      result = round;
      commitment = round.next_server_seed_hash;
      try { const verified = await verifyCoinFlip(round, hash) && round.won === (selected === round.outcome); if (get(session)?.id !== id) return; proof = verified ? 'verified' : 'failed'; }
      catch { if (get(session)?.id !== id) return; proof = 'unavailable'; }
      try { await refreshWalletData(id, true); }
      catch { notice = 'Round recorded. Balance refresh is delayed; reopen your wallet to refresh.'; }
    } catch (err) {
      if (get(session)?.id === id) {
        error = err instanceof Error ? err.message : 'Could not confirm the round. Check your balance before retrying.';
        // A stale commitment or an uncertain response must not be blindly replayed.
        commitment = '';
        await loadCommitment(id);
        await refreshWalletData(id, true).catch(() => {});
      }
    } finally { busy = false; }
  }
</script>

<section id="coin-flip" aria-labelledby="coin-flip-title" class="py-20 border-t border-border bg-surface/30">
  <div class="max-w-5xl mx-auto px-4 sm:px-6">
    <div class="mb-8 text-center space-y-3">
      <span class="badge-gold">Provably Fair · Instant</span>
      <h2 id="coin-flip-title" class="text-3xl font-extrabold text-white">Provably Fair Coin Flip</h2>
      <p class="text-sm text-gray-400">Cryptographic SHA-256 commit-reveal fairness with instant USDT settlement.</p>
    </div>
    <div class="grid lg:grid-cols-2 gap-6 items-start">
      <div class="card-glass border-border-gold p-6 sm:p-8 space-y-6">
        <div class="coin-stage" aria-hidden="true">
          <div class:flipping={busy} class="coin">{busy ? '↻' : result?.outcome === 'tails' ? 'T' : 'H'}</div>
        </div>
        {#if !$session}
          <p class="text-center text-sm text-gray-400">Sign in to play with your active balance.</p>
          <button type="button" class="btn-gold w-full justify-center" onclick={() => modalStore.open('auth')}>Sign in to play</button>
        {:else}
          <div class="flex items-center justify-between text-sm"><span class="text-gray-400">Active balance</span><strong class="text-gold">{money($balance)} USDT</strong></div>
          <form onsubmit={(event) => { event.preventDefault(); void flip(); }} class="space-y-4">
            <fieldset disabled={busy} class="space-y-4">
              <legend class="text-xs text-gray-400 mb-2">Choose your side</legend>
              <div class="grid grid-cols-2 gap-3">
                {#each ['heads', 'tails'] as side}
                  <button type="button" aria-pressed={choice === side} onclick={() => choice = side as CoinSide} class="side {choice === side ? 'selected' : ''}">{side === 'heads' ? 'Heads' : 'Tails'}</button>
                {/each}
              </div>
              <label for="coin-bet" class="block text-xs text-gray-400">Bet amount (USDT)</label>
              <input id="coin-bet" type="number" min={MIN_WAGER_USDT} step="0.01" required bind:value={betAmount} class="input-base" />
              <div class="grid grid-cols-3 gap-2">
                {#each COIN_FLIP_CHIPS as amount}<button type="button" class="btn-secondary text-xs flex-1 justify-center" onclick={() => betAmount = amount}>${amount < 1 ? amount.toFixed(2) : amount}</button>{/each}
              </div>
            </fieldset>
            <p class="text-xs text-gray-400">Win: +{money(betAmount || 0)} USDT profit (2× payout including your stake). Loss: -{money(betAmount || 0)} USDT.</p>
            <button type="submit" class="btn-gold w-full justify-center py-3" disabled={proof === 'failed' || busy || loadingCommitment || !commitment || !validBet || betAmount > $balance}>{busy ? 'Flipping…' : loadingCommitment ? 'Loading commitment…' : 'Flip Coin'}</button>
          </form>
          {#if !commitment && !loadingCommitment}<button type="button" class="text-xs text-gold underline" onclick={() => loadCommitment()}>Retry commitment</button>{/if}
        {/if}
        {#if error}<p role="alert" class="alert-error text-sm">{error}</p>{/if}
        {#if result}
          <div role="status" class="rounded-xl border p-4 space-y-2 {result.won ? 'border-green-500/40 bg-green-500/10' : 'border-gold/30 bg-gold/5'}">
            <h3 class="font-bold text-white">
              {#if result.won}You won +{money(result.bet_amount)} USDT!
              {:else}Outcome: {result.outcome === 'heads' ? 'Heads' : 'Tails'} — -{money(result.bet_amount)} USDT{/if}
            </h3>
            <p class="text-sm text-gray-200">Updated balance: {money(result.new_balance)} USDT</p>
          </div>
        {/if}
        {#if notice}<p role="status" class="text-xs text-yellow-400">{notice}</p>{/if}
      </div>
      <div class="card-glass p-6 sm:p-8 space-y-4">
        <h3 class="text-lg font-bold text-white">How Provably Fair Works</h3>
        <p class="text-sm text-gray-400 leading-relaxed">A SHA-256 commitment locks in the coin flip before you bet. After each round, the revealed seed lets your browser verify the commitment and outcome independently.</p>
        {#if result}
          <p role="status" class="text-xs {proof === 'verified' ? 'text-green-400' : 'text-red-400'}">{proof === 'verified' ? 'Seed commitment and outcome verified in your browser.' : proof === 'failed' ? 'Verification failed. Inspect the round proof before playing again.' : 'Verification unavailable in this browser.'}</p>
        {/if}
        <details class="text-xs text-gray-400 space-y-3">
          <summary class="cursor-pointer text-gold">Verify fairness</summary>
          <p>Hash the revealed seed as UTF-8 with SHA-256 to match the played commitment. Hash seed + ":outcome": an even first byte means heads; odd means tails.</p>
          {#if result}
            <p>Round ID: <code class="break-all">{result.round_id}</code></p>
            <p>Revealed seed: <code class="break-all">{result.server_seed}</code></p>
            <p>Played commitment: <code class="break-all">{result.server_seed_hash}</code></p>
          {:else}<p>Your round proof appears here after a flip.</p>{/if}
          {#if commitment}<p>Next commitment: <code data-testid="coin-commitment" class="break-all">{commitment}</code></p>{/if}
        </details>
      </div>
    </div>
  </div>
</section>

<style>
  .coin-stage { display:flex; justify-content:center; perspective:700px; padding:12px; }
  .coin { width:110px; height:110px; display:grid; place-items:center; border-radius:50%; border:6px double #a6824a; background:radial-gradient(circle at 30% 20%,#f9df9c,#a6824a 65%,#584021); color:#211b10; font-size:3rem; font-weight:900; box-shadow:0 8px 40px #a6824a33,inset 0 0 0 4px #f9df9c66; }
  .flipping { animation:flip .7s ease-in-out infinite; }
  .side { padding:14px; border:1px solid #ffffff20; border-radius:12px; color:#9ca3af; font-weight:700; transition:background .2s,border-color .2s; }
  .side.selected { border-color:#a6824a; background:#a6824a22; color:#e8c480; }
  @keyframes flip { to { transform:rotateY(720deg) rotateZ(12deg); } }
  @media (prefers-reduced-motion:reduce) { .flipping { animation:none; opacity:.65; } }
</style>
