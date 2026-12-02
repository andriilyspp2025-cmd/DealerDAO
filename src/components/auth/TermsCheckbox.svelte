<script lang="ts">
  import { sitePath } from '../../lib/site-path';
  import { AUTH_TEXT } from '../../constants/auth';
  import { t } from '../../stores/langStore';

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
    <a href={sitePath('/terms')} target="_blank" class="text-gold underline">{$t('termsLinkLabel')}</a>,
    <a href={sitePath('/privacy')} target="_blank" class="text-gold underline">{$t('privacyLinkLabel')}</a> {$t('andWord')}
    <a href={sitePath('/responsible-gambling')} target="_blank" class="text-gold underline">{$t('responsibleLinkLabel')}</a>.
  </span>
</label>
