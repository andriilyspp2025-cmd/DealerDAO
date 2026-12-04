<script lang="ts">
  import EditorialIcon from '../icons/EditorialIcon.svelte';
  import { AUTH_TEXT } from '../../constants/auth';
  import { US_STATES } from '../../data/us-states';
  import { t } from '../../stores/langStore';

  let { 
    usState = $bindable(''),
    isRestricted = $bindable(false)
  }: { 
    usState: string;
    isRestricted: boolean;
  } = $props();

  const allowed = US_STATES.filter((s) => s.status === 'allowed');
  const notAllowed = US_STATES.filter((s) => s.status === 'not_allowed');

  $effect(() => {
    const state = US_STATES.find((s) => s.code === usState);
    isRestricted = state ? state.status !== 'allowed' : false;
  });
</script>

<div class="panel-gold p-3.5 space-y-2 animate-in fade-in duration-150">
  <div class="flex justify-between items-center">
    <label for="player-us-state-select" class="form-label mb-0 text-gold">{AUTH_TEXT.guest.usStateLabel} <span class="text-accent-red">*</span></label>
    <span class="text-[11px] text-gray-400">{AUTH_TEXT.guest.usStateRegulatoryNote}</span>
  </div>
  <select id="player-us-state-select" bind:value={usState} required class="input-base cursor-pointer">
    <option value="" disabled selected>{AUTH_TEXT.guest.usStateDefaultOption}</option>
    <optgroup label={$t('usStatesAllowed')}>
      {#each allowed as s}
        <option value={s.code}>{s.name_en}</option>
      {/each}
    </optgroup>
    <optgroup label={$t('usStatesNotAllowed')}>
      {#each notAllowed as s}
        <option value={s.code}>{s.name_en}</option>
      {/each}
    </optgroup>
  </select>

  {#if usState}
    {#if isRestricted}
      <div class="alert-error">
        <EditorialIcon name="alert" size={20} /> <strong>{AUTH_TEXT.guest.usStateRestrictedAlert}</strong> ({usState})
      </div>
    {:else}
      <div class="alert-success">
        ✓ <strong>{AUTH_TEXT.guest.usStateAllowedAlert}</strong>
      </div>
    {/if}
  {/if}
</div>
