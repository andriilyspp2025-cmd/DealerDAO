<script lang="ts">
  import CalcInputs from './calculator/CalcInputs.svelte';
  import CalcResults from './calculator/CalcResults.svelte';

  let game = $state('blackjack');
  let minBet = $state(10);
  let maxBet = $state(100);
  let riskProfile = $state<'conservative' | 'balanced' | 'aggressive'>('balanced');

  const gameMultipliers: Record<string, { base: number; bufferPct: number }> = {
    blackjack: { base: 60, bufferPct: 0.25 },
    roulette: { base: 80, bufferPct: 0.35 },
    baccarat: { base: 70, bufferPct: 0.30 },
    poker: { base: 90, bufferPct: 0.40 }
  };

  const riskFactors = {
    conservative: 1.5,
    balanced: 1.0,
    aggressive: 0.7
  };

  let mult = $derived(gameMultipliers[game] || gameMultipliers.blackjack);
  let riskFactor = $derived(riskFactors[riskProfile]);
  let recommendedBankroll = $derived(Math.round(maxBet * mult.base * riskFactor));
  let riskBuffer = $derived(Math.round(recommendedBankroll * mult.bufferPct));
  let maxDrawdown = $derived(Math.round(maxBet * 25 * (riskProfile === 'aggressive' ? 1.4 : 1.0)));
  let breakEvenRounds = $derived(Math.round(recommendedBankroll / (maxBet * 0.02)));
</script>

<div class="card-glass border-border-gold shadow-gold max-w-4xl mx-auto">
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
    <CalcInputs bind:game bind:minBet bind:maxBet bind:riskProfile />
    <CalcResults {recommendedBankroll} {riskBuffer} {maxDrawdown} {breakEvenRounds} />
  </div>
</div>
