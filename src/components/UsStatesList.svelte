<script lang="ts">
  import { currentLang, t } from '../stores/langStore';
  import { ALLOWED_STATES, NOT_ALLOWED_STATES, US_STATES_LAST_VERIFIED } from '../data/us-states';

  let lang = $state<'uk' | 'en'>('en');
  currentLang.subscribe((v) => (lang = v));

  const name = (s: { name_en: string; name_ua: string }) => (lang === 'uk' ? s.name_ua : s.name_en);
  const note = (s: { note_en?: string; note_ua?: string }) => (lang === 'uk' ? s.note_ua : s.note_en);
</script>

<div class="space-y-10 max-w-3xl mx-auto">
  <div class="card-glass border-border-gold p-6 sm:p-8 space-y-4">
    <h2 class="text-lg font-bold text-white">{$t('usStatesAllowed')}</h2>
    <ul class="space-y-3">
      {#each ALLOWED_STATES as s (s.code)}
        <li class="flex flex-col sm:flex-row sm:items-baseline gap-x-3 gap-y-0.5">
          <span class="font-bold text-white shrink-0">{name(s)}</span>
          {#if note(s)}
            <span class="text-xs text-gray-400">{note(s)}</span>
          {/if}
        </li>
      {/each}
    </ul>
  </div>

  <div class="card-glass p-6 sm:p-8 space-y-4">
    <h2 class="text-lg font-bold text-white">{$t('usStatesNotAllowed')}</h2>
    <ul class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
      {#each NOT_ALLOWED_STATES as s (s.code)}
        <li class="text-sm text-gray-300">{name(s)}</li>
      {/each}
    </ul>
  </div>

  <div class="space-y-2 text-xs text-gray-400">
    <p><span class="font-semibold text-gray-300">{$t('usStatesLastVerifiedLabel')}</span> {US_STATES_LAST_VERIFIED}</p>
    <p>{$t('usStatesDisclaimer')}</p>
  </div>
</div>
