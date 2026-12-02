<script lang="ts">
  import { sitePath } from '../../lib/site-path';
  import { DEALER_CALC_TEXT } from '../../constants/dealerCalc';

  let {
    dealerMonthlyEarnings,
    dealerDailyEarnings,
    totalDailyTurnover
  }: {
    dealerMonthlyEarnings: number;
    dealerDailyEarnings: number;
    totalDailyTurnover: number;
  } = $props();

  const e = DEALER_CALC_TEXT.earnings;
</script>

<div class="calc-summary-panel text-center">
  <div>
    <span class="text-[11px] font-bold uppercase tracking-wider text-gold">{e.badge}</span>
    <div class="text-4xl font-extrabold text-white mt-2">
      ${dealerMonthlyEarnings.toLocaleString('en-US')} <span class="text-sm font-normal text-gold">{e.monthlySuffix}</span>
    </div>
    <p class="text-xs text-gray-400 mt-1">{e.dailyPrefix} <strong>${dealerDailyEarnings.toLocaleString('en-US')}<span> {e.dailySuffix}</span></strong></p>
  </div>

  <div class="summary-stat-box">
    <div class="flex justify-between">
      <span class="text-gray-400">{e.turnoverLabel}</span>
      <strong class="text-white">${totalDailyTurnover.toLocaleString('en-US')} USDT</strong>
    </div>
    <div class="flex justify-between">
      <span class="text-gray-400">{e.shareLabel}</span>
      <strong class="text-accent-green">{e.shareValue}</strong>
    </div>
  </div>

  <a href={sitePath('/dealer-application')} class="btn-gold w-full py-3 block text-center">
    {e.ctaButton}
  </a>
</div>
