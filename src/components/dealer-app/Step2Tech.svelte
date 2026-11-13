<script lang="ts">
  import { DEALER_APP_TEXT } from '../../constants/dealerApp';
  import Select from '../ui/Select.svelte';

  let {
    streamFormat = $bindable('webrtc'),
    internetSpeed = $bindable('50+'),
    hasCamera = $bindable(true),
    hasMic = $bindable(true)
  }: {
    streamFormat: string;
    internetSpeed: string;
    hasCamera: boolean;
    hasMic: boolean;
  } = $props();

  const t = DEALER_APP_TEXT.step2;
</script>

<div class="space-y-5 animate-in fade-in">
  <h3 class="text-lg font-bold text-white">{t.title}</h3>

  <div>
    <label for="app-stream-format" class="form-label">{t.streamFormatLabel}</label>
    <Select bind:value={streamFormat} options={t.streamFormats as any} label={t.streamFormatLabel} id="app-stream-format" />
  </div>

  <div>
    <label for="app-internet-speed" class="form-label">{t.internetSpeedLabel}</label>
    <Select bind:value={internetSpeed} options={t.internetSpeeds as any} label={t.internetSpeedLabel} id="app-internet-speed" />
  </div>

  <div class="space-y-3 pt-2">
    <span class="form-label mb-0 block">{t.peripheralsLabel}</span>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <label class="checkbox-tile p-3">
        <input type="checkbox" bind:checked={hasCamera} class="rounded text-gold" />
        <span>{t.cameraLabel}</span>
      </label>
      <label class="checkbox-tile p-3">
        <input type="checkbox" bind:checked={hasMic} class="rounded text-gold" />
        <span>{t.micLabel}</span>
      </label>
    </div>
  </div>
</div>
