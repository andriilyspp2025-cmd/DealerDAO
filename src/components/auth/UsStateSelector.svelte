<script lang="ts">
  import { AUTH_TEXT, US_STATE_OPTIONS } from '../../constants/auth';

  let { 
    usState = $bindable(''),
    isRestricted = $bindable(false)
  }: { 
    usState: string;
    isRestricted: boolean;
  } = $props();

  $effect(() => {
    isRestricted = (US_STATE_OPTIONS.restrictedCodes as readonly string[]).includes(usState);
  });
</script>

<div class="panel-gold p-3.5 space-y-2 animate-in fade-in duration-150">
  <div class="flex justify-between items-center">
    <label for="player-us-state-select" class="form-label mb-0 text-gold">{AUTH_TEXT.guest.usStateLabel} <span class="text-accent-red">*</span></label>
    <span class="text-[11px] text-gray-400">{AUTH_TEXT.guest.usStateRegulatoryNote}</span>
  </div>
  <select id="player-us-state-select" bind:value={usState} required class="input-base cursor-pointer">
    <option value="" disabled selected>{AUTH_TEXT.guest.usStateDefaultOption}</option>
    <optgroup label={AUTH_TEXT.guest.usStateAllowedGroup}>
      {#each US_STATE_OPTIONS.allowed as opt}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </optgroup>
    <optgroup label={AUTH_TEXT.guest.usStateRestrictedGroup}>
      {#each US_STATE_OPTIONS.restricted as opt}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </optgroup>
  </select>

  {#if usState}
    {#if isRestricted}
      <div class="alert-error">
        ❌ <strong>{AUTH_TEXT.guest.usStateRestrictedAlert}</strong> ({usState})
      </div>
    {:else}
      <div class="alert-success">
        ✓ <strong>{AUTH_TEXT.guest.usStateAllowedAlert}</strong>
      </div>
    {/if}
  {/if}
</div>
