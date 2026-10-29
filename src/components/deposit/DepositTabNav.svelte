<script lang="ts">
  import { DEPOSIT_TEXT } from '../../constants/deposit';
  import IconCard from '../icons/IconCard.svelte';
  import IconCrypto from '../icons/IconCrypto.svelte';

  let { 
    activeTab = $bindable('fiat') 
  }: { 
    activeTab: 'fiat' | 'crypto'; 
  } = $props();
</script>

<div class="switch-tab-group">
  <button 
    type="button" 
    class={activeTab === 'fiat' ? 'switch-tab-btn-active' : 'switch-tab-btn-inactive'}
    onclick={() => activeTab = 'fiat'}
  >
    <IconCard />
    <span>{DEPOSIT_TEXT.tabs.fiat}</span>
  </button>

  <button 
    type="button" 
    class={activeTab === 'crypto' ? 'switch-tab-btn-active' : 'switch-tab-btn-inactive'}
    onclick={() => activeTab = 'crypto'}
  >
    <IconCrypto />
    <span>{DEPOSIT_TEXT.tabs.crypto}</span>
  </button>
</div>
