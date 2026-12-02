<script lang="ts">
  import { sitePath } from '../../lib/site-path';
  import { DEALER_APP_TEXT } from '../../constants/dealerApp';

  let {
    agreeDealerAgreement = $bindable(false),
    agreeTerms = $bindable(false),
    agreeAml = $bindable(false),
    agreeArbitrage = $bindable(false),
    agreeAge = $bindable(false)
  }: {
    agreeDealerAgreement: boolean;
    agreeTerms: boolean;
    agreeAml: boolean;
    agreeArbitrage: boolean;
    agreeAge: boolean;
  } = $props();

  const t = DEALER_APP_TEXT.step4;
</script>

<div class="space-y-5 animate-in fade-in">
  <div class="flex items-center justify-between">
    <h3 class="text-lg font-bold text-white">{t.title}</h3>
    <span class="text-xs text-accent-red font-semibold">{t.requiredNote}</span>
  </div>

  <div class="alert-error">
    <p>{t.warningNotice}</p>
  </div>

  <div class="space-y-3">
    <label class="choice-row">
      <input type="checkbox" bind:checked={agreeDealerAgreement} required class="rounded text-gold mt-0.5" />
      <span>
        {t.checkDealer.before}<a href={sitePath('/dealer-agreement')} target="_blank" class="text-gold underline">{t.checkDealer.link}</a>{t.checkDealer.after}
      </span>
    </label>

    <label class="choice-row">
      <input type="checkbox" bind:checked={agreeTerms} required class="rounded text-gold mt-0.5" />
      <span>
        {t.checkTerms.before}<a href={sitePath('/terms')} target="_blank" class="text-gold underline">{t.checkTerms.link}</a>{t.checkTerms.after}
      </span>
    </label>

    <label class="choice-row">
      <input type="checkbox" bind:checked={agreeAml} required class="rounded text-gold mt-0.5" />
      <span>
        {t.checkAml.before}<a href={sitePath('/aml')} target="_blank" class="text-gold underline">{t.checkAml.link}</a>{t.checkAml.after}
      </span>
    </label>

    <label class="choice-row">
      <input type="checkbox" bind:checked={agreeArbitrage} required class="rounded text-gold mt-0.5" />
      <span>
        {t.checkArbitrage}
      </span>
    </label>

    <label class="choice-row">
      <input type="checkbox" bind:checked={agreeAge} required class="rounded text-gold mt-0.5" />
      <span>
        {t.checkAge}
      </span>
    </label>
  </div>
</div>
