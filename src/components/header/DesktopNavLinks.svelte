<script lang="ts">
  import { MAIN_NAV_LINKS } from '../../constants/navigation';
</script>

<nav class="hidden lg:flex items-center gap-6">
  {#each MAIN_NAV_LINKS as link}
    <a href={link.href} class="nav-link {link.isSpecial ? 'text-gold' : ''}">{link.label}</a>
  {/each}
</nav>
