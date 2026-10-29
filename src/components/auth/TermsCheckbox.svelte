<script lang="ts">
  import { AUTH_TEXT } from '../../constants/auth';

  let { checked = $bindable(false) }: { checked: boolean } = $props();
</script>

<label class="flex items-start gap-3 cursor-pointer select-none text-xs text-gray-300 pt-1">
  <input 
    type="checkbox" 
    bind:checked 
    required 
    class="mt-0.5 rounded border-border text-gold focus:ring-gold bg-black/40" 
  />
  <span>
    {AUTH_TEXT.guest.termsPart1} <strong>{AUTH_TEXT.guest.termsAge}</strong>. {AUTH_TEXT.guest.termsPart2} 
    <a href="/legal#terms" target="_blank" class="text-gold underline">{AUTH_TEXT.guest.termsTermsLink}</a>, 
    <a href="/legal#privacy" target="_blank" class="text-gold underline">{AUTH_TEXT.guest.termsPrivacyLink}</a> та 
    <a href="/legal#responsible" target="_blank" class="text-gold underline">{AUTH_TEXT.guest.termsResponsibleLink}</a>.
  </span>
</label>
