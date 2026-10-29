<script lang="ts">
  import { DEALER_APP_TEXT } from '../../constants/dealerApp';

  let { 
    dealerName, 
    dealerEmail 
  }: { 
    dealerName: string; 
    dealerEmail: string; 
  } = $props();

  const success = DEALER_APP_TEXT.success;
</script>

<div class="text-center py-12 space-y-4 animate-in fade-in">
  <div class="success-check-circle">
    ✓
  </div>
  <h2 class="text-2xl font-bold text-white">{success.title}</h2>
  <p class="text-sm text-gray-300 max-w-md mx-auto">
    {success.description(dealerName, dealerEmail)}
  </p>
  <div class="pt-4">
    <a href="/" class="btn-gold">{success.homeButton}</a>
  </div>
</div>
