<script lang="ts">
  import { CONTACT_PAGE_TEXT } from '../constants/contact';
  import Select from './ui/Select.svelte';
  import type { SelectOption } from './ui/Select.svelte';

  let reason = $state('');

  let options = $derived<SelectOption[]>(
    CONTACT_PAGE_TEXT.form.reasons.map((r) => ({ value: r.value, label: r.label }))
  );
</script>

<Select
  bind:value={reason}
  {options}
  placeholder={CONTACT_PAGE_TEXT.form.reasonDefaultOption}
  label={CONTACT_PAGE_TEXT.form.reasonLabel}
  id="contact-reason"
/>
<input type="hidden" name="reason" bind:value={reason} />
