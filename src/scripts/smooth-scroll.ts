import type Lenis from 'lenis';

export function initSmoothScroll(signal: AbortSignal) {
  const enabled = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let scroll: Lenis | undefined;

  const destroy = () => {
    scroll?.destroy();
    scroll = undefined;
  };

  const sync = async () => {
    if (!enabled.matches) return destroy();
    if (scroll) return;
    try {
      const { default: SmoothScroll } = await import('lenis');
      if (signal.aborted || !enabled.matches || scroll) return;
      scroll = new SmoothScroll({
        wheelMultiplier: .75,
        lerp: .08,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: true,
        allowNestedScroll: true,
        prevent: (element) => element.matches('[role="dialog"], .modal-overlay, .fancybox__container, textarea, select'),
      });
    } catch {
      // The document remains natively scrollable if the optional chunk fails to load.
    }
  };

  enabled.addEventListener('change', sync, { signal });
  document.addEventListener('astro:before-preparation', () => scroll?.reset(), { signal });
  document.addEventListener('click', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
    // Clear wheel inertia before Astro or the browser handles a fragment, including #top.
    if (anchor instanceof HTMLAnchorElement && anchor.hash && anchor.origin === location.origin && !anchor.target && !anchor.hasAttribute('download')) {
      scroll?.reset();
    }
  }, { capture: true, signal });
  signal.addEventListener('abort', destroy, { once: true });

  void sync();
}
