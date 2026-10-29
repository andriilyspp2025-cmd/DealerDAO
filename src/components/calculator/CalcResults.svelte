<script lang="ts">
  import { modalStore } from '../../stores/modalStore';
  import { CALCULATOR_TEXT } from '../../constants/calculator';

  let {
    recommendedBankroll,
    riskBuffer,
    maxDrawdown,
    breakEvenRounds
  }: {
    recommendedBankroll: number;
    riskBuffer: number;
    maxDrawdown: number;
    breakEvenRounds: number;
  } = $props();

  const res = CALCULATOR_TEXT.results;

  function handleLaunchRoom() {
    modalStore.open('deposit');
  }
</script>

<div class="calc-summary-panel">
  <div>
    <span class="text-[11px] font-bold uppercase tracking-wider text-gold">{res.badge}</span>
    <div class="mt-2">
      <span class="text-xs text-gray-400 block">{res.bankrollLabel}</span>
      <div class="text-3xl font-extrabold text-white mt-1">
        ${recommendedBankroll.toLocaleString('en-US')} <span class="text-sm font-normal text-gold">{res.currency}</span>
      </div>
    </div>
  </div>

  <div class="space-y-2.5 pt-2 border-t border-border text-xs">
    <div class="flex justify-between items-center text-gray-300">
      <span class="text-gray-400">{res.bufferLabel}</span>
      <strong class="text-white">${riskBuffer.toLocaleString('en-US')} {res.currency}</strong>
    </div>
    <div class="flex justify-between items-center text-gray-300">
      <span class="text-gray-400">{res.drawdownLabel}</span>
      <strong class="text-accent-amber">${maxDrawdown.toLocaleString('en-US')} {res.currency}</strong>
    </div>
    <div class="flex justify-between items-center text-gray-300">
      <span class="text-gray-400">{res.breakEvenLabel}</span>
      <strong class="text-accent-green">~{breakEvenRounds} {res.breakEvenSuffix}</strong>
    </div>
  </div>

  <button 
    type="button" 
    class="btn-gold w-full py-3"
    onclick={handleLaunchRoom}
  >
    {res.ctaButton}
  </button>
</div>
