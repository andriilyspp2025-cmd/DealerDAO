<script lang="ts">
  import { t } from '../../stores/langStore';
<<<<<<< HEAD
  import Select from '../ui/Select.svelte';
  import type { SelectOption } from '../ui/Select.svelte';
=======
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1

  let {
    game = $bindable('blackjack'),
    minBet = $bindable(10),
    maxBet = $bindable(100),
    riskProfile = $bindable<'conservative' | 'balanced' | 'aggressive'>('balanced')
  }: {
    game: string;
    minBet: number;
    maxBet: number;
    riskProfile: 'conservative' | 'balanced' | 'aggressive';
  } = $props();

<<<<<<< HEAD
  let gameOptions = $derived<SelectOption[]>([
    { value: 'blackjack', label: $t('calcGameBlackjack') },
    { value: 'roulette', label: $t('calcGameRoulette') },
    { value: 'baccarat', label: $t('calcGameBaccarat') },
    { value: 'poker', label: $t('calcGamePoker') }
  ]);
=======
  const gameOptionKeys: Record<string, 'calcGameBlackjack' | 'calcGameRoulette' | 'calcGameBaccarat' | 'calcGamePoker'> = {
    blackjack: 'calcGameBlackjack',
    roulette: 'calcGameRoulette',
    baccarat: 'calcGameBaccarat',
    poker: 'calcGamePoker'
  };
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1

  const riskProfiles: Array<{ id: 'conservative' | 'balanced' | 'aggressive'; key: 'calcRiskConservative' | 'calcRiskBalanced' | 'calcRiskAggressive' }> = [
    { id: 'conservative', key: 'calcRiskConservative' },
    { id: 'balanced', key: 'calcRiskBalanced' },
    { id: 'aggressive', key: 'calcRiskAggressive' }
  ];
</script>

<div class="lg:col-span-7 space-y-5">
  <div>
    <h3 class="text-xl font-bold text-white mb-1">{$t('calcInputsTitle')}</h3>
    <p class="text-xs text-gray-400">{$t('calcInputsDesc')}</p>
  </div>

  <div>
    <label for="calc-game-select" class="form-label">{$t('calcGameLabel')}</label>
<<<<<<< HEAD
    <Select bind:value={game} options={gameOptions} label={$t('calcGameLabel')} id="calc-game-select" />
=======
    <select id="calc-game-select" bind:value={game} class="input-base cursor-pointer">
      {#each Object.entries(gameOptionKeys) as [id, key]}
        <option value={id}>{$t(key)}</option>
      {/each}
    </select>
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
  </div>

  <div class="grid grid-cols-2 gap-4">
    <div>
      <label for="calc-min-bet-input" class="form-label">{$t('calcMinBetLabel')}</label>
      <input
        id="calc-min-bet-input"
        type="number"
        min="1"
        max="100"
        bind:value={minBet}
        class="input-base font-semibold"
      />
    </div>
    <div>
      <label for="calc-max-bet-input" class="form-label">{$t('calcMaxBetLabel')}</label>
      <input
        id="calc-max-bet-input"
        type="number"
        min="10"
        max="2000"
        step="10"
        bind:value={maxBet}
        class="input-base font-semibold"
      />
    </div>
  </div>

  <div>
    <span class="form-label">{$t('calcRiskProfileLabel')}</span>
    <div class="grid grid-cols-3 gap-2">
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
