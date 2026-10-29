<script lang="ts">
  import { DEPOSIT_TEXT } from '../../constants/deposit';

  let { 
    selectedAmount = $bindable(50) 
  }: { 
    selectedAmount: number; 
  } = $props();

  const presets = DEPOSIT_TEXT.fiat.presets;
</script>

<div class="grid grid-cols-4 gap-2">
  {#each presets as preset}
    <button 
      type="button"
      class={selectedAmount === preset ? 'preset-btn-active' : 'preset-btn-inactive'}
      onclick={() => selectedAmount = preset}
    >
      ${preset}
    </button>
  {/each}
</div>
