import type { TransitionBeforePreparationEvent, TransitionBeforeSwapEvent } from 'astro:transitions/client';
import { modalStore } from '../stores/modalStore';

const closeEase = 'cubic-bezier(0.76, 0, 0.24, 1)';
const openEase = 'cubic-bezier(0.22, 1, 0.36, 1)';
const coverDuration = 250;

export function initRouteTransitions() {
  const root = document.documentElement;
  const curtain = document.querySelector<HTMLElement>('[data-route-curtain]');
  const panel = curtain?.firstElementChild;
  if (!curtain || !panel || typeof panel.animate !== 'function') return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  type Route = {
    animations: Animation[];
    signal: AbortSignal;
    still: boolean;
    readyAt?: number;
    hero?: HTMLElement;
    heroTimer?: number;
  };
  let active: Route | undefined;
  let swapping: Route | undefined;

  const finish = (route: Route) => {
    route.animations.forEach((animation) => animation.cancel());
    clearTimeout(route.heroTimer);
    route.hero?.removeAttribute('data-hero-pending');
    if (active !== route) return;
    active = undefined;
    curtain.hidden = true;
    delete root.dataset.routePhase;
  };

  document.addEventListener('astro:before-preparation', (event) => {
    const preparation = event as TransitionBeforePreparationEvent;
    const { from, to } = preparation;
    if (from.pathname.replace(/\/$/, '') === to.pathname.replace(/\/$/, '') && from.search === to.search) return;

    const main = document.getElementById('main-content');
    const edge = curtain.hidden ? 'translateY(100%)' : getComputedStyle(panel).transform;
    const pose = main && active ? getComputedStyle(main) : null;
    const start = { transform: pose?.transform ?? 'none', opacity: pose?.opacity ?? 1 };
    if (active) finish(active);

    const route: Route = { animations: [], signal: preparation.signal, still: reduced.matches };
    active = route;
    preparation.signal.addEventListener('abort', () => {
      // A superseding navigation can reverse an in-flight curtain in the same turn.
      queueMicrotask(() => { if (active === route) finish(route); });
    }, { once: true });
    modalStore.close();
    if (route.still) return;

    root.dataset.routePhase = 'outgoing';
    curtain.hidden = false;
    const startTime = performance.now();
    if (main) {
      const leave = main.animate([start, { transform: 'translateY(-20px) scale(.985)', opacity: .4 }], {
        duration: 320, easing: closeEase, fill: 'forwards', id: 'route-outgoing',
      });
      leave.startTime = startTime;
      route.animations.push(leave);
    }
    const cover = panel.animate([{ transform: edge }, { transform: 'translateY(0)' }], {
      duration: coverDuration, easing: closeEase, fill: 'forwards', id: 'route-curtain-cover',
    });
    cover.startTime = startTime;
    route.animations.push(cover);
    const covered = cover.finished.catch(() => {});

    const load = preparation.loader;
    preparation.loader = async () => {
      try {
        await load();
        if (preparation.defaultPrevented || preparation.signal.aborted) {
          if (active === route) finish(route);
          return;
        }
        await covered;
        if (active === route) {
          route.readyAt = performance.now();
          root.dataset.routePhase = 'covered';
        }
      } catch (error) {
        if (active === route) finish(route);
        throw error;
      }
    };
  });

  document.addEventListener('astro:before-swap', (event) => {
    const swap = event as TransitionBeforeSwapEvent;
    const next = swap.newDocument.documentElement;
    next.classList.toggle('dark', root.classList.contains('dark'));
    next.lang = root.lang;
    // Astro swaps the document and restores scroll behind the live curtain.
    // Skipping the UA snapshots leaves the persistent layers live on screen.
    swap.viewTransition.skipTransition();
    swapping = active?.signal === swap.signal ? active : undefined;
    if (root.dataset.routePhase) next.dataset.routePhase = root.dataset.routePhase;
    if (!swapping || root.dataset.routePhase !== 'covered') return;
    const main = swap.newDocument.getElementById('main-content');
    if (main?.querySelector('.hero-line')) {
      swapping.hero = main;
      main.dataset.heroPending = '';
    }
  });

  document.addEventListener('astro:after-swap', () => {
    const route = swapping;
    swapping = undefined;
    if (!route || active !== route) return;
    const main = document.getElementById('main-content');
    if (!main) return finish(route);

    root.dataset.routePhase = 'incoming';
    const now = performance.now();
    // Keep the two animations on one clock, including a short Astro swap.
    const startTime = Math.max(route.readyAt ?? now, now - 60);
    const enter = route.still
      ? main.animate([{ opacity: .92 }, { opacity: 1 }], { duration: 90, id: 'route-fade' })
      : main.animate([{ transform: 'translateY(28px)', opacity: 0 }, { transform: 'none', opacity: 1 }], {
          duration: 450, easing: openEase, id: 'route-incoming',
        });
    enter.startTime = startTime;
    route.animations.push(enter);
    if (!route.still) {
      const reveal = panel.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-101%)' }], {
        duration: 360, easing: closeEase, fill: 'forwards', id: 'route-curtain-reveal',
      });
      reveal.startTime = startTime;
      route.animations.push(reveal);
      void reveal.finished.then(() => { if (active === route) curtain.hidden = true; }, () => {});
      if (route.hero) route.heroTimer = window.setTimeout(() => route.hero?.removeAttribute('data-hero-pending'), 235);
    }
    void enter.finished.then(() => finish(route), () => {});
  });

  reduced.addEventListener('change', () => { if (reduced.matches && active) finish(active); });
}
