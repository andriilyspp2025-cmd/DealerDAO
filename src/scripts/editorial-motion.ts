export function initEditorialMotion() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const desktop = matchMedia('(min-width: 1024px)');
  const glow = document.querySelector('.ambient-glow');
  const grid = document.querySelector<HTMLElement>('.ambient-grid');
  const progress = document.querySelector<HTMLElement>('[data-scroll-progress]');
  let collage: HTMLElement | null;
  let scrollFrame = 0;
  let magnetic: HTMLElement | null = null;
  let galleryPhoto: HTMLElement | null = null;
  let previousRoom: HTMLElement | null = null;
  let previousSpotlight: HTMLElement | null = null;
  let frame = 0;
  let pointer: PointerEvent;
  let drift: Animation | undefined;

  const updateAmbientMotion = () => {
    drift?.cancel();
    drift = reduced.matches ? undefined : glow?.animate?.([
      { transform: 'none' },
      { transform: 'translate3d(4%, -3%, 0) scale(1.06)' },
    ], {
      id: 'ambient-drift', duration: 22_000, easing: 'ease-in-out', iterations: Infinity, direction: 'alternate',
    });
  };
  reduced.addEventListener('change', updateAmbientMotion);
  updateAmbientMotion();

  function updateScrollMotion() {
    scrollFrame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    const bounds = collage && desktop.matches && finePointer.matches && !reduced.matches
      ? collage.getBoundingClientRect()
      : null;

    if (progress) {
      const ratio = max <= 0 ? 0 : Math.min(1, Math.max(0, scrollY / max));
      progress.style.setProperty('--scroll-progress', String(ratio));
    }
    if (bounds && bounds.top < innerHeight && bounds.bottom > 0) {
      const travel = (innerHeight - bounds.top) / (innerHeight + bounds.height);
      collage?.style.setProperty('--studio-shift', `${(travel * 2 - 1) * 22}px`);
    }
  }

  function queueScrollMotion() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollMotion);
  }

  const pageSize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(queueScrollMotion);
  const updatePage = () => {
    collage = document.querySelector<HTMLElement>('[data-gallery-parallax]');
    pageSize?.disconnect();
    pageSize?.observe(document.body);
    cancelAnimationFrame(scrollFrame);
    updateScrollMotion();
  };
  window.addEventListener('scroll', queueScrollMotion, { passive: true });
  window.addEventListener('resize', queueScrollMotion, { passive: true });
  reduced.addEventListener('change', queueScrollMotion);
  finePointer.addEventListener('change', queueScrollMotion);
  document.addEventListener('astro:after-swap', updatePage);
  updatePage();

  function clearPosition(element: HTMLElement | null, x: string, y: string) {
    element?.style.removeProperty(x);
    element?.style.removeProperty(y);
  }

  function resetRoom() {
    previousRoom?.removeAttribute('data-tilting');
    previousRoom = null;
  }

  function resetPageTargets() {
    cancelAnimationFrame(frame);
    frame = 0;
    resetRoom();
    previousSpotlight?.removeAttribute('data-spotlit');
    previousSpotlight = null;
    clearPosition(magnetic, '--magnet-x', '--magnet-y');
    magnetic = null;
    clearPosition(galleryPhoto, '--studio-view-x', '--studio-view-y');
    galleryPhoto = null;
  }

  function resetPointer() {
    resetPageTargets();
    grid?.removeAttribute('style');
  }

  window.addEventListener('pointermove', (event) => {
    if (reduced.matches || !finePointer.matches || event.pointerType === 'touch') return;
    pointer = event;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const x = pointer.clientX / innerWidth - .5;
      const y = pointer.clientY / innerHeight - .5;
      grid?.style.setProperty('--grid-x', x * 35 + 'px');
      grid?.style.setProperty('--grid-y', y * 28 + 'px');
      grid?.style.setProperty('--grid-rx', 17 - y * 16 + 'deg');
      grid?.style.setProperty('--grid-ry', -12 + x * 22 + 'deg');

      const target = pointer.target instanceof Element ? pointer.target : null;
      const button = target?.closest<HTMLElement>('[data-magnetic]:not(:disabled)') ?? null;
      if (button !== magnetic) clearPosition(magnetic, '--magnet-x', '--magnet-y');
      if (button) {
        const bounds = button.getBoundingClientRect();
        const relativeX = (pointer.clientX - bounds.left) / bounds.width - .5;
        const relativeY = (pointer.clientY - bounds.top) / bounds.height - .5;
        const distance = Math.hypot(relativeX, relativeY);
        const scale = distance ? Math.min(12, 6 / distance) : 0;
        button.style.setProperty('--magnet-x', relativeX * scale + 'px');
        button.style.setProperty('--magnet-y', relativeY * scale + 'px');
      }
      magnetic = button;

      const photo = target?.closest<HTMLElement>('[data-gallery-preview]') ?? null;
      if (photo !== galleryPhoto) clearPosition(galleryPhoto, '--studio-view-x', '--studio-view-y');
      if (photo) {
        const bounds = photo.getBoundingClientRect();
        photo.style.setProperty('--studio-view-x', pointer.clientX - bounds.left + 'px');
        photo.style.setProperty('--studio-view-y', pointer.clientY - bounds.top + 'px');
      }
      galleryPhoto = photo;

      const spotlight = target?.closest<HTMLElement>('[data-trust-spotlight]') ?? null;
      if (spotlight !== previousSpotlight) previousSpotlight?.removeAttribute('data-spotlit');
      if (spotlight) {
        const bounds = spotlight.getBoundingClientRect();
        spotlight.style.setProperty('--trust-x', pointer.clientX - bounds.left + 'px');
        spotlight.style.setProperty('--trust-y', pointer.clientY - bounds.top + 'px');
        spotlight.dataset.spotlit = '';
      }
      previousSpotlight = spotlight;

      const room = target?.closest<HTMLElement>('[data-room-tilt]') ?? null;
      if (room !== previousRoom) resetRoom();
      if (!room) return;
      const bounds = room.getBoundingClientRect();
      const roomX = (pointer.clientX - bounds.left) / bounds.width;
      const roomY = (pointer.clientY - bounds.top) / bounds.height;
      room.style.setProperty('--room-x', roomX * 100 + '%');
      room.style.setProperty('--room-y', roomY * 100 + '%');
      room.style.setProperty('--room-rx', (.5 - roomY) * 8 + 'deg');
      room.style.setProperty('--room-ry', (roomX - .5) * 8 + 'deg');
      room.dataset.tilting = '';
      previousRoom = room;
    });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', resetPointer);
  window.addEventListener('blur', resetPointer);
  reduced.addEventListener('change', resetPointer);
  finePointer.addEventListener('change', resetPointer);
  document.addEventListener('astro:before-swap', resetPageTargets);
}

export function initEditorialReveals(signal: AbortSignal) {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: .14 });
  document.querySelectorAll('[data-scroll-reveal]').forEach((element) => observer.observe(element));
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}
