<script lang="ts">
  import EditorialIcon from '../icons/EditorialIcon.svelte';
  import { AUTH_TEXT } from '../../constants/auth';

  let { email = $bindable('') }: { email: string } = $props();
</script>

<div>
  <div class="flex justify-between items-center mb-1.5">
    <label for="player-email-input" class="form-label mb-0">{AUTH_TEXT.guest.emailLabel}</label>
    <span class="badge-gold py-0.5 text-[11px]">{AUTH_TEXT.guest.emailRecommendedBadge}</span>
  </div>
  <input 
    id="player-email-input" 
    type="email" 
    bind:value={email} 
    placeholder={AUTH_TEXT.guest.emailPlaceholder} 
    class="input-base"
  />
  <div class="bonus-notice-box">
    <EditorialIcon name="shield" size={20} />
    <span><strong>{AUTH_TEXT.guest.emailBalanceNoteTitle}</strong> {AUTH_TEXT.guest.emailBalanceNoteBody}</span>
  </div>
</div>
