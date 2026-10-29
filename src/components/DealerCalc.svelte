<script lang="ts">
  import DealerCalcSliders from './dealer-calc/DealerCalcSliders.svelte';
  import DealerEarningsSummary from './dealer-calc/DealerEarningsSummary.svelte';

  let streamHours = $state(4);
  let playersCount = $state(4);
  let avgBet = $state(25);

  const handsPerHour = 50;
  let totalDailyTurnover = $derived(streamHours * handsPerHour * playersCount * avgBet);
  let dealerDailyEarnings = $derived(Math.round(totalDailyTurnover * 0.025 * 0.90));
  let dealerMonthlyEarnings = $derived(dealerDailyEarnings * 24);
</script>

<div class="card-glass border-border-gold max-w-4xl mx-auto p-6 sm:p-8">
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
    <DealerCalcSliders bind:streamHours bind:playersCount bind:avgBet />
    <DealerEarningsSummary {dealerMonthlyEarnings} {dealerDailyEarnings} {totalDailyTurnover} />
  </div>
</div>
