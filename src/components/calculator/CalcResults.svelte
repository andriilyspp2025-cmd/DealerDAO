<script lang="ts">
  import { untrack } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { modalStore } from '../../stores/modalStore';
  import { t } from '../../stores/langStore';
  import { riskProfileKeys } from '../../constants/calculator';
  import type { calculateBankroll, RiskProfile } from '../../lib/bankroll-calculator.mjs';

  type Result = ReturnType<typeof calculateBankroll>['result'];
  let { result, riskProfile }: { result: Result; riskProfile: RiskProfile } = $props();

  const levels = { conservative: 1, balanced: 2, aggressive: 3 };
  const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  let displayed = $state.raw(untrack(() => result));

  $effect(() => {
    const next = result;
    const start = untrack(() => displayed);
    if (prefersReducedMotion.current || !next || !start || start === next) {
      displayed = next;
      return;
    }

    const started = performance.now();
    let frame = requestAnimationFrame(function count(timestamp) {
      const elapsed = Math.min(1, (timestamp - started) / 300);
      if (elapsed === 1) {
        displayed = next;
        return;
      }

      const progress = cubicOut(Math.max(0, elapsed));
      displayed = {
        recommendedBankroll: start.recommendedBankroll + (next.recommendedBankroll - start.recommendedBankroll) * progress,
        riskBuffer: start.riskBuffer + (next.riskBuffer - start.riskBuffer) * progress,
        maxDrawdown: start.maxDrawdown + (next.maxDrawdown - start.maxDrawdown) * progress,
        breakEvenRounds: start.breakEvenRounds + (next.breakEvenRounds - start.breakEvenRounds) * progress,
      };
      frame = requestAnimationFrame(count);
    });
    return () => cancelAnimationFrame(frame);
  });

  function handleLaunchRoom() {
    modalStore.open('deposit');
  }
</script>

{#snippet num(key: keyof NonNullable<Result>, live = false)}
  {#if result}
    <span class="calc-number" aria-hidden="true">{formatter.format((displayed ?? result)[key])}</span><span class="sr-only" aria-live={live ? 'polite' : undefined}>{formatter.format(result[key])}{live ? ' USDT' : ''}</span>
  {/if}
{/snippet}

<div class="calc-summary-panel">
  {#if result}
    <div>
      <span class="text-[11px] font-bold uppercase tracking-wider text-gold">{$t('calcResultBadge')}</span>
      <div class="mt-2">
        <span class="text-xs text-gray-400 block">{$t('calcBankrollLabel')}</span>
        <div class="text-3xl font-extrabold text-white mt-1">
          ${@render num('recommendedBankroll', true)} <span class="text-sm font-normal text-gold" aria-hidden="true">USDT</span>
        </div>
      </div>
    </div>

    <div class="space-y-2.5 pt-2 border-t border-border text-xs">
      <div class="flex justify-between items-center text-gray-300">
        <span class="text-gray-400">{$t('calcBufferLabel')}</span>
        <strong class="text-white">${@render num('riskBuffer')} USDT</strong>
      </div>
      <div class="flex justify-between items-center text-gray-300">
        <span class="text-gray-400">{$t('calcDrawdownLabel')}</span>
        <strong class="text-accent-amber">${@render num('maxDrawdown')} USDT</strong>
      </div>
      <div class="flex justify-between items-center text-gray-300">
        <span class="text-gray-400">{$t('calcBreakEvenLabel')}</span>
        <strong class="text-accent-green">~{@render num('breakEvenRounds')} {$t('calcBreakEvenSuffix')}</strong>
      </div>
    </div>

    <div class="risk-scale" data-risk-profile={riskProfile}>
      <div class="risk-label" aria-hidden="true">
        <span>{$t('calcRiskProfileLabel')}</span>
        <strong>{$t(riskProfileKeys[riskProfile])}</strong>
      </div>
      <div class="risk-track" role="meter" aria-label={$t('calcRiskProfileLabel')} aria-valuemin="0" aria-valuemax="3" aria-valuenow={levels[riskProfile]} aria-valuetext={$t(riskProfileKeys[riskProfile])}>
        <span class="risk-fill" style:--risk-level={levels[riskProfile] / 3}></span>
      </div>
    </div>

    <button
      type="button"
      class="btn-gold w-full py-3"
      onclick={handleLaunchRoom}
    >
      {$t('calcCtaButton')}
    </button>
  {:else}
    <div>
      <span class="text-[11px] font-bold uppercase tracking-wider text-gold">{$t('calcResultBadge')}</span>
      <p class="mt-2 text-sm text-gray-300" role="status">{$t('calcResultUnavailable')}</p>
    </div>
  {/if}
</div>

<style>
  .calc-number { font-variant-numeric: tabular-nums; }
  .risk-scale {
    --risk-fill: #a6824a;
    --risk-edge: #765520;
    display: grid;
    gap: .4rem;
  }
  .risk-scale[data-risk-profile="conservative"] { --risk-fill: #004225; --risk-edge: #004225; }
  .risk-scale[data-risk-profile="aggressive"] { --risk-fill: #4a0000; --risk-edge: #4a0000; }
  :global(.dark) .risk-scale { --risk-edge: #e5c98a; }
  :global(.dark) .risk-scale[data-risk-profile="conservative"] { --risk-edge: #66c797; }
  :global(.dark) .risk-scale[data-risk-profile="aggressive"] { --risk-edge: #ff8084; }
  .risk-label {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: .2rem .5rem;
    color: rgb(var(--color-text-muted));
    font: .7rem/1.4 ui-monospace, monospace;
  }
  .risk-label strong { color: rgb(var(--color-text-primary)); }
  .risk-track {
    height: 6px;
    overflow: hidden;
    border: 1px solid var(--editorial-rule);
    border-radius: 3px;
    background: rgb(var(--color-background));
  }
  .risk-fill {
    display: block;
    width: 100%;
    height: 100%;
    scale: var(--risk-level) 1;
    transform-origin: left center;
    background: var(--risk-fill);
    box-shadow: inset 0 0 0 1px var(--risk-edge);
  }
  @media (prefers-reduced-motion: no-preference) {
    .risk-fill { transition: scale 300ms ease-out, background-color 300ms, box-shadow 300ms; }
  }
</style>
