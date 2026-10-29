<script lang="ts">
  import { AUTH_TEXT, COUNTRY_OPTIONS } from '../../constants/auth';

  let { country = $bindable('') }: { country: string } = $props();
</script>

<div>
  <label for="player-country-select" class="form-label">{AUTH_TEXT.guest.countryLabel} <span class="text-gold">*</span></label>
  <select id="player-country-select" bind:value={country} required class="input-base cursor-pointer">
    <option value="" disabled selected>{AUTH_TEXT.guest.countryDefaultOption}</option>
    {#each COUNTRY_OPTIONS as opt}
      <option value={opt.value}>{opt.label}</option>
    {/each}
  </select>
</div>
