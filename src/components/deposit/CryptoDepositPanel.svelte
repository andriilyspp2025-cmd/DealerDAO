<script lang="ts">
  import IconShield from '../icons/IconShield.svelte';
  import { DEPOSIT_TEXT } from '../../constants/deposit';
  import IconQrCode from '../icons/IconQrCode.svelte';

  let copySuccess = $state(false);

  function copyCryptoAddress() {
    navigator.clipboard.writeText(DEPOSIT_TEXT.crypto.addressValue);
    copySuccess = true;
    setTimeout(() => copySuccess = false, 2000);
  }
</script>

<div class="space-y-4">
  <div class="panel-dark text-center space-y-3">
    <div class="qr-placeholder-box">
      <IconQrCode />
    </div>

    <div>
      <label for="crypto-address-input" class="text-xs text-gray-400 block mb-1">{DEPOSIT_TEXT.crypto.addressLabel}</label>
      <div class="flex gap-2">
        <input 
          id="crypto-address-input"
          type="text" 
          value={DEPOSIT_TEXT.crypto.addressValue} 
          readonly 
          class="input-base text-xs font-mono select-all text-center"
        />
        <button 
          type="button" 
          class="btn-secondary text-xs px-3"
          onclick={copyCryptoAddress}
        >
          {copySuccess ? DEPOSIT_TEXT.crypto.copySuccess : DEPOSIT_TEXT.crypto.copyDefault}
        </button>
      </div>
    </div>
  </div>

  <div class="panel-dark text-xs text-gray-400 space-y-1.5">
    <div class="flex items-center gap-2 text-gold font-semibold">
      <IconShield size={16} />
      <span>{DEPOSIT_TEXT.crypto.amlNoticeTitle}</span>
    </div>
    <p>
      {DEPOSIT_TEXT.crypto.amlNoticeBody}
    </p>
  </div>
</div>
