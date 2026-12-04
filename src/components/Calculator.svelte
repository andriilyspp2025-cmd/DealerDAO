<script lang="ts">
  import { onMount } from 'svelte';
  import CalcInputs from './calculator/CalcInputs.svelte';
  import CalcResults from './calculator/CalcResults.svelte';
  import { calculateBankroll, type RiskProfile } from '../lib/bankroll-calculator.mjs';

  let game = $state('blackjack');
  let minBet = $state<number | null | undefined>(10);
  let maxBet = $state<number | null | undefined>(100);
  let riskProfile = $state<RiskProfile>('balanced');
  let ready = $state(false);

  onMount(() => { ready = true; });

  let calculation = $derived(calculateBankroll(game, minBet, maxBet, riskProfile));
</script>

<div class="card-glass border-border-gold shadow-gold max-w-4xl mx-auto" data-i18n-ignore>
  <fieldset class="min-w-0 border-0 p-0" disabled={!ready}>
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <CalcInputs bind:game bind:minBet bind:maxBet bind:riskProfile errors={calculation.errors} />
      <CalcResults result={calculation.result} {riskProfile} />
    </div>
  </fieldset>
</div>
