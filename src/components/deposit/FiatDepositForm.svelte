<script lang="ts">
  import { modalStore } from '../../stores/modalStore';
  import { DEPOSIT_TEXT } from '../../constants/deposit';
  import { t } from '../../stores/langStore';
  import FiatPresets from './FiatPresets.svelte';

  let fiatAmount = $state(50);

  function handleFiatSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (fiatAmount === 100) {
      modalStore.open('declined');
    } else {
      alert($t('depositSuccessAlert', { amount: fiatAmount }));
      modalStore.close();
    }
  }
</script>

<form onsubmit={handleFiatSubmit} class="space-y-4">
  <div>
    <label for="fiat-amount-input" class="form-label">{DEPOSIT_TEXT.fiat.amountLabel}</label>
    <div class="relative flex items-center">
      <span class="absolute left-3.5 text-gold font-bold">{DEPOSIT_TEXT.fiat.currencySymbol}</span>
      <input 
        id="fiat-amount-input"
        type="number" 
        min="10" 
        max="5000" 
        step="5" 
        bind:value={fiatAmount}
        class="input-base pl-8 font-semibold text-base"
      />
    </div>
  </div>

  <FiatPresets bind:selectedAmount={fiatAmount} />

  <button type="submit" class="btn-gold w-full py-3">
    {DEPOSIT_TEXT.fiat.submitButton}
  </button>

  <div class="fiat-notice-box">
    <span class="text-gold">ℹ</span>
    <span><strong>{DEPOSIT_TEXT.fiat.noticeMinTitle}</strong> {DEPOSIT_TEXT.fiat.noticeMinBody}</span>
  </div>
</form>
