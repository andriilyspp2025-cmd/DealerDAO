<script lang="ts">
  import { sitePath } from '../../lib/site-path';
  import { t } from '../../stores/langStore';

  let { 
    dealerName, 
    dealerEmail 
  }: { 
    dealerName: string; 
    dealerEmail: string; 
  } = $props();
</script>

<div class="text-center py-12 space-y-4 animate-in fade-in">
  <div class="success-check-circle">
    ✓
  </div>
  <h2 class="text-2xl font-bold text-white">{$t('dealerSuccessTitle')}</h2>
  <p class="text-sm text-gray-300 max-w-md mx-auto">
    {$t('dealerSuccessDesc', { name: dealerName, email: dealerEmail })}
  </p>
  <div class="pt-4">
    <a href={sitePath('/')} class="btn-gold">{$t('dealerHomeButton')}</a>
  </div>
</div>
