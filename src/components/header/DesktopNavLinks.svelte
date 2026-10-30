<script lang="ts">
  import { t, type TranslationKey } from '../../stores/langStore';
  import { MAIN_NAV_LINKS } from '../../constants/navigation';

  const keyByHref: Partial<Record<string, TranslationKey>> = {
    '/live-rooms': 'navLiveRooms',
    '/#how-it-works': 'navHowItWorks',
    '/#security': 'navSecurity',
    '/dealer': 'navForDealers'
  };
</script>

<nav class="hidden lg:flex items-center gap-6">
  {#each MAIN_NAV_LINKS as link}
    <a href={link.href} class="nav-link {link.isSpecial ? 'text-gold' : ''}">
      {keyByHref[link.href] ? $t(keyByHref[link.href]!) : link.label}
    </a>
  {/each}
</nav>
