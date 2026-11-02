<script lang="ts">
  import { modalStore } from '../../stores/modalStore';
  import { t } from '../../stores/langStore';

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

  function handleLaunchRoom() {
    modalStore.open('deposit');
  }
</script>

<div class="calc-summary-panel">
  <div>
    <span class="text-[11px] font-bold uppercase tracking-wider text-gold">{$t('calcResultBadge')}</span>
    <div class="mt-2">
      <span class="text-xs text-gray-400 block">{$t('calcBankrollLabel')}</span>
      <div class="text-3xl font-extrabold text-white mt-1">
        ${recommendedBankroll.toLocaleString('en-US')} <span class="text-sm font-normal text-gold">USDT</span>
      </div>
    </div>
  </div>

  <div class="space-y-2.5 pt-2 border-t border-border text-xs">
    <div class="flex justify-between items-center text-gray-300">
      <span class="text-gray-400">{$t('calcBufferLabel')}</span>
      <strong class="text-white">${riskBuffer.toLocaleString('en-US')} USDT</strong>
    </div>
    <div class="flex justify-between items-center text-gray-300">
      <span class="text-gray-400">{$t('calcDrawdownLabel')}</span>
      <strong class="text-accent-amber">${maxDrawdown.toLocaleString('en-US')} USDT</strong>
    </div>
    <div class="flex justify-between items-center text-gray-300">
      <span class="text-gray-400">{$t('calcBreakEvenLabel')}</span>
      <strong class="text-accent-green">~{breakEvenRounds} {$t('calcBreakEvenSuffix')}</strong>
    </div>
  </div>

  <button
    type="button"
    class="btn-gold w-full py-3"
    onclick={handleLaunchRoom}
  >
    {$t('calcCtaButton')}
  </button>
</div>
