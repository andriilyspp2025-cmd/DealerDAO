<script lang="ts">
  import { DEALER_APP_TEXT } from '../../constants/dealerApp';

  let {
    step,
    onPrev,
    onNext,
    onSubmit
  }: {
    step: number;
    onPrev: () => void;
    onNext: () => void;
    onSubmit: () => void;
  } = $props();

  const nav = DEALER_APP_TEXT.navigation;
</script>

<div class="step-nav-bar">
  {#if step > 1}
    <button type="button" class="btn-secondary text-xs px-5 py-2.5" onclick={onPrev}>
      {nav.prev}
    </button>
  {:else}
    <div></div>
  {/if}

  {#if step < 4}
    <button type="button" class="btn-gold text-xs px-6 py-2.5" onclick={onNext}>
      {nav.next}
    </button>
  {:else}
    <button type="button" class="btn-gold text-xs px-8 py-3" onclick={onSubmit}>
      {nav.submit}
    </button>
  {/if}
</div>
