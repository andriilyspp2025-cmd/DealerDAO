export function initAnchorFocus(signal: AbortSignal) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let frame = 0;
  let pulse: Animation | undefined;

  function trackArrival(hash: string, focus: boolean) {
    if (!hash) return;
    let id: string;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const section = document.getElementById(id);
    if (!section?.hasAttribute('data-anchor-target')) return;
    cancelAnimationFrame(frame);
    pulse?.cancel();

    const started = performance.now();
    const inset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;

    const check = (now: number) => {
      const top = section.getBoundingClientRect().top + scrollY - inset;
      const max = root.scrollHeight - innerHeight;
      const destination = Math.max(0, Math.min(max, top));
      if (Math.abs(destination - scrollY) > 2) {
        if (now - started < 1500) frame = requestAnimationFrame(check);
        return;
      }

      if (focus) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
      }
      if (reduced.matches) return;
      const panel = (section.matches('section') && section.firstElementChild) || section;
      pulse = panel.animate([
        { outline: '2px solid rgb(var(--color-gold) / .82)', outlineOffset: '0px', boxShadow: '0 0 18px 4px rgb(var(--color-gold) / .28)' },
        { outline: '2px solid rgb(var(--color-gold) / .38)', outlineOffset: '7px', boxShadow: '0 0 25px 8px rgb(var(--color-gold) / .14)', offset: .42 },
        { outline: '2px solid rgb(var(--color-gold) / 0)', outlineOffset: '14px', boxShadow: '0 0 34px 12px rgb(var(--color-gold) / 0)' },
      ], { duration: 1400, easing: 'cubic-bezier(.22, 1, .36, 1)', id: 'anchor-focus-pulse' });
    };

    frame = requestAnimationFrame(check);
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download')) return;
    if (link.origin === location.origin && link.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '') && link.search === location.search) {
      trackArrival(link.hash, true);
    }
  }, { capture: true, signal });

  trackArrival(location.hash, false);
  reduced.addEventListener('change', () => pulse?.cancel(), { signal });
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame);
    pulse?.cancel();
  }, { once: true });
}
