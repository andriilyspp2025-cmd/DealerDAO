<script lang="ts">
  import { CALCULATOR_TEXT } from '../../constants/calculator';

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

  const inputs = CALCULATOR_TEXT.inputs;
</script>

<div class="lg:col-span-7 space-y-5">
  <div>
    <h3 class="text-xl font-bold text-white mb-1">{inputs.title}</h3>
    <p class="text-xs text-gray-400">{inputs.description}</p>
  </div>

  <div>
    <label for="calc-game-select" class="form-label">{inputs.gameLabel}</label>
    <select id="calc-game-select" bind:value={game} class="input-base cursor-pointer">
      {#each inputs.games as g}
        <option value={g.id}>{g.label}</option>
      {/each}
    </select>
  </div>

  <div class="grid grid-cols-2 gap-4">
    <div>
      <label for="calc-min-bet-input" class="form-label">{inputs.minBetLabel}</label>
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
      <label for="calc-max-bet-input" class="form-label">{inputs.maxBetLabel}</label>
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
    <span class="form-label">{inputs.riskProfileLabel}</span>
    <div class="grid grid-cols-3 gap-2">
      {#each inputs.riskProfiles as p}
        <button 
          type="button" 
          class={riskProfile === p.id ? 'btn-tab-active' : 'btn-tab-inactive'}
          onclick={() => riskProfile = p.id as any}
        >{p.label}</button>
      {/each}
    </div>
  </div>
</div>
