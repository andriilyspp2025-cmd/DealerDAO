<script lang="ts">
  import { onMount } from 'svelte';
  import { currentLang } from '../../stores/langStore';

  let isDark = $state(true);
  let transitioning = false;
  let activeTransition: ViewTransition | undefined;
  const label = $derived($currentLang === 'uk' ? 'Темна тема' : 'Dark theme');

  onMount(() => {
    const root = document.documentElement;
    const sync = () => { isDark = root.classList.contains('dark'); };
    const observer = new MutationObserver(sync);
    const finishRift = () => {
      activeTransition?.skipTransition();
      root.classList.remove('theme-rift');
    };
    sync();
    observer.observe(root, { attributeFilter: ['class'] });
    document.addEventListener('astro:before-preparation', finishRift);
    document.addEventListener('astro:after-preparation', finishRift);
    return () => {
      observer.disconnect();
      document.removeEventListener('astro:before-preparation', finishRift);
      document.removeEventListener('astro:after-preparation', finishRift);
      activeTransition?.skipTransition();
    };
  });

  async function toggle(event: MouseEvent) {
    if (transitioning) return;
    const root = document.documentElement;
    const next = !root.classList.contains('dark');
    const apply = () => {
      root.classList.add('theme-changing');
      root.classList.toggle('dark', next);
      isDark = next;
      try { localStorage.setItem('dealerdao-theme', next ? 'dark' : 'light'); } catch {}
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-changing')));
    };

    if (!document.startViewTransition || root.hasAttribute('data-astro-transition') || root.hasAttribute('data-route-phase') || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }

    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    root.style.setProperty('--rift-x', x + 'px');
    root.style.setProperty('--rift-y', y + 'px');
    root.style.setProperty('--rift-radius', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px');

    transitioning = true;
    root.classList.add('theme-rift');
    try {
      activeTransition = document.startViewTransition(apply);
      await activeTransition.finished;
    } catch {
      apply();
    } finally {
      root.classList.remove('theme-rift');
      activeTransition = undefined;
      transitioning = false;
    }
  }
</script>

<button class="theme-toggle" type="button" aria-label={label} aria-pressed={isDark} title={label} onclick={toggle}>
  {#if isDark}
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
      <path d="M20.9 13.1A9 9 0 0 1 10.9 3a9 9 0 1 0 10 10.1Z" />
    </svg>
  {:else}
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
      <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </svg>
  {/if}
</button>
