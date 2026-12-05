<script lang="ts">
  import { sitePath } from '../../lib/site-path';
  import { t, type TranslationKey } from '../../stores/langStore';
  import { MAIN_NAV_LINKS } from '../../constants/navigation';

  let { currentHref }: { currentHref: string } = $props();

  const keyByHref: Partial<Record<string, TranslationKey>> = {
    '/live-rooms': 'navLiveRooms',
    '/tournaments': 'navTournaments',
    '/#how-it-works': 'navHowItWorks',
    '/#security': 'navSecurity',
    '/dealer': 'navForDealers'
  };
</script>

<nav class="hidden lg:flex items-center gap-3 xl:gap-6">
  {#each MAIN_NAV_LINKS as link}
    <a href={sitePath(link.href)} class="nav-link {link.isSpecial ? 'text-gold' : ''}" aria-current={currentHref === link.href ? (link.href.includes('#') ? 'location' : 'page') : undefined}>
      {keyByHref[link.href] ? $t(keyByHref[link.href]!) : link.label}
    </a>
  {/each}
</nav>
