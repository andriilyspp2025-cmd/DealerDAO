<script lang="ts">
  import { DEPOSIT_TEXT } from '../../constants/deposit';
  import IconDeposit from '../icons/IconDeposit.svelte';
</script>

<div class="flex items-center gap-3">
  <div class="icon-box-gold">
    <IconDeposit size={40} />
  </div>
  <div>
    <h2 class="text-xl font-bold text-white">{DEPOSIT_TEXT.header.title}</h2>
    <p class="text-xs text-gray-400">{DEPOSIT_TEXT.header.subtitle}</p>
  </div>
</div>
