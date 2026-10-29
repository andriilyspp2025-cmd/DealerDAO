<script lang="ts">
  import { DEALER_APP_TEXT } from '../../constants/dealerApp';

  let {
    knowsProvablyFair = $bindable(true),
    acceptsCvMonitoring = $bindable(true),
    acceptsRecording = $bindable(true)
  }: {
    knowsProvablyFair: boolean;
    acceptsCvMonitoring: boolean;
    acceptsRecording: boolean;
  } = $props();

  const t = DEALER_APP_TEXT.step3;
</script>

<div class="space-y-5 animate-in fade-in">
  <h3 class="text-lg font-bold text-white">{t.title}</h3>

  <div class="panel-soft-gold text-xs text-gray-300 space-y-2">
    <strong class="text-gold block">{t.bannerTitle}</strong>
    <p>{t.bannerDesc}</p>
  </div>

  <div class="space-y-3">
    <label class="choice-row">
      <input type="checkbox" bind:checked={knowsProvablyFair} class="rounded text-gold mt-0.5" />
      <span>{t.check1}</span>
    </label>
    <label class="choice-row">
      <input type="checkbox" bind:checked={acceptsCvMonitoring} class="rounded text-gold mt-0.5" />
      <span>{t.check2}</span>
    </label>
    <label class="choice-row">
      <input type="checkbox" bind:checked={acceptsRecording} class="rounded text-gold mt-0.5" />
      <span>{t.check3}</span>
    </label>
  </div>
</div>
