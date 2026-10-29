<script lang="ts">
  import { DEALER_APP_TEXT } from '../../constants/dealerApp';

  let {
    dealerName = $bindable(''),
    dealerEmail = $bindable(''),
    hasExperience = $bindable('yes'),
    games = $bindable({ blackjack: true, roulette: false, baccarat: false, poker: false }),
    englishLevel = $bindable('intermediate')
  }: {
    dealerName: string;
    dealerEmail: string;
    hasExperience: string;
    games: { blackjack: boolean; roulette: boolean; baccarat: boolean; poker: boolean };
    englishLevel: string;
  } = $props();

  const t = DEALER_APP_TEXT.step1;
</script>

<div class="space-y-5 animate-in fade-in">
  <h3 class="text-lg font-bold text-white">{t.title}</h3>

  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <div>
      <label for="app-dealer-name" class="form-label">{t.nameLabel} <span class="text-gold">*</span></label>
      <input id="app-dealer-name" type="text" bind:value={dealerName} required placeholder={t.namePlaceholder} class="input-base" />
    </div>
    <div>
      <label for="app-dealer-email" class="form-label">{t.emailLabel} <span class="text-gold">*</span></label>
      <input id="app-dealer-email" type="email" bind:value={dealerEmail} required placeholder={t.emailPlaceholder} class="input-base" />
    </div>
  </div>

  <div>
    <label class="form-label">{t.experienceQuestion}</label>
    <div class="flex gap-4">
      <label class="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
        <input type="radio" name="exp" value="yes" bind:group={hasExperience} class="text-gold" /> {t.expOptionYes}
      </label>
      <label class="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
        <input type="radio" name="exp" value="no" bind:group={hasExperience} class="text-gold" /> {t.expOptionNo}
      </label>
    </div>
  </div>

  <div>
    <label class="form-label">{t.gamesQuestion}</label>
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
      <label class="checkbox-tile">
        <input type="checkbox" bind:checked={games.blackjack} class="rounded text-gold" /> {t.games.blackjack}
      </label>
      <label class="checkbox-tile">
        <input type="checkbox" bind:checked={games.roulette} class="rounded text-gold" /> {t.games.roulette}
      </label>
      <label class="checkbox-tile">
        <input type="checkbox" bind:checked={games.baccarat} class="rounded text-gold" /> {t.games.baccarat}
      </label>
      <label class="checkbox-tile">
        <input type="checkbox" bind:checked={games.poker} class="rounded text-gold" /> {t.games.poker}
      </label>
    </div>
  </div>

  <div>
    <label for="app-english-select" class="form-label">{t.englishLabel}</label>
    <select id="app-english-select" bind:value={englishLevel} class="input-base cursor-pointer">
      {#each t.englishOptions as opt}
        <option value={opt.value}>{opt.label}</option>
      {/each}
    </select>
  </div>
</div>
