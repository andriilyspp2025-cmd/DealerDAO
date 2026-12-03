<script lang="ts">
  import { t, type TranslationKey } from '../../stores/langStore';
  import { stakeLimits, type StakeError } from '../../lib/bankroll-calculator.mjs';
  import Select from '../ui/Select.svelte';
  import type { SelectOption } from '../ui/Select.svelte';

  let {
    game = $bindable('blackjack'),
    minBet = $bindable(),
    maxBet = $bindable(),
    riskProfile = $bindable<'conservative' | 'balanced' | 'aggressive'>('balanced'),
    errors
  }: {
    game: string;
    minBet: number | null | undefined;
    maxBet: number | null | undefined;
    riskProfile: 'conservative' | 'balanced' | 'aggressive';
    errors: Record<keyof typeof stakeLimits, StakeError | null>;
  } = $props();

  let gameOptions = $derived<SelectOption[]>([
    { value: 'blackjack', label: $t('calcGameBlackjack') },
    { value: 'roulette', label: $t('calcGameRoulette') },
    { value: 'baccarat', label: $t('calcGameBaccarat') },
    { value: 'poker', label: $t('calcGamePoker') }
  ]);

  const riskProfiles: Array<{ id: 'conservative' | 'balanced' | 'aggressive'; key: 'calcRiskConservative' | 'calcRiskBalanced' | 'calcRiskAggressive' }> = [
    { id: 'conservative', key: 'calcRiskConservative' },
    { id: 'balanced', key: 'calcRiskBalanced' },
    { id: 'aggressive', key: 'calcRiskAggressive' }
  ];

  const errorKeys: Record<StakeError, TranslationKey> = {
    required: 'calcStakeRequired',
    range: 'calcStakeRange',
    step: 'calcStakeStep',
    order: 'calcStakeOrder',
  };
</script>

<div class="lg:col-span-7 space-y-5">
  <div>
    <h3 class="text-xl font-bold text-white mb-1">{$t('calcInputsTitle')}</h3>
    <p class="text-xs text-gray-400">{$t('calcInputsDesc')}</p>
  </div>

  <div>
    <label for="calc-game-select" class="form-label">{$t('calcGameLabel')}</label>
    <Select bind:value={game} options={gameOptions} label={$t('calcGameLabel')} id="calc-game-select" includeSelectionInLabel />
  </div>

  <p id="calc-stake-hint" class="text-xs text-gray-400">{$t('calcStakeHint')}</p>
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
      <label for="calc-min-bet-input" class="form-label">{$t('calcMinBetLabel')}</label>
      <input
        id="calc-min-bet-input"
        type="number"
        min={stakeLimits.minBet.min}
        max={stakeLimits.minBet.max}
        step={stakeLimits.minBet.step}
        bind:value={minBet}
        aria-invalid={!!errors.minBet}
        aria-describedby={errors.minBet ? 'calc-stake-hint calc-min-bet-error' : 'calc-stake-hint'}
        class="input-base font-semibold aria-[invalid=true]:border-red-400"
      />
      {#if errors.minBet}
        <p id="calc-min-bet-error" class="mt-1.5 text-sm text-red-300">{$t(errorKeys[errors.minBet], stakeLimits.minBet)}</p>
      {/if}
    </div>
    <div>
      <label for="calc-max-bet-input" class="form-label">{$t('calcMaxBetLabel')}</label>
      <input
        id="calc-max-bet-input"
        type="number"
        min={stakeLimits.maxBet.min}
        max={stakeLimits.maxBet.max}
        step={stakeLimits.maxBet.step}
        bind:value={maxBet}
        aria-invalid={!!errors.maxBet}
        aria-describedby={errors.maxBet ? 'calc-stake-hint calc-max-bet-error' : 'calc-stake-hint'}
        class="input-base font-semibold aria-[invalid=true]:border-red-400"
      />
      {#if errors.maxBet}
        <p id="calc-max-bet-error" class="mt-1.5 text-sm text-red-300">{$t(errorKeys[errors.maxBet], stakeLimits.maxBet)}</p>
      {/if}
    </div>
  </div>

  <div>
    <span class="form-label">{$t('calcRiskProfileLabel')}</span>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
      {#each riskProfiles as p}
        <button
          type="button"
          class={riskProfile === p.id ? 'chip-risk-active' : 'chip-risk-inactive'}
          aria-pressed={riskProfile === p.id}
          onclick={() => riskProfile = p.id}
        >{riskProfile === p.id ? `✓ ${$t(p.key)}` : $t(p.key)}</button>
      {/each}
    </div>
  </div>
</div>
