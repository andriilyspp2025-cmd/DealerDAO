<script lang="ts">
  import { DEALER_APP_TEXT } from '../../constants/dealerApp';
  import { t } from '../../stores/langStore';

  let { step }: { step: number } = $props();

  const titles = DEALER_APP_TEXT.progress.stepTitles;
</script>

<div class="mb-8 space-y-2">
  <div class="flex justify-between items-center text-xs text-gray-400">
    <span>{$t('dealerStepOf', { current: step, total: 4 })}</span>
    <span class="text-gold font-semibold">{titles[step - 1]}</span>
  </div>
  <div class="progress-track">
    <div 
      class="progress-bar-gold" 
      style="width: {(step / 4) * 100}%"
    ></div>
  </div>
</div>
