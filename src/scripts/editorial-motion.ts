export function initEditorialMotion() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(pointer: fine)');
  const grid = document.querySelector<HTMLElement>('.ambient-grid');
  let previousRoom: HTMLElement | null = null;
  let previousSpotlight: HTMLElement | null = null;
  let frame = 0;
  let pointer: PointerEvent;

  function resetRoom() {
    previousRoom?.removeAttribute('data-tilting');
    previousRoom = null;
  }

  function resetPointer() {
    cancelAnimationFrame(frame);
    frame = 0;
    grid?.removeAttribute('style');
    resetRoom();
    previousSpotlight?.removeAttribute('data-spotlit');
    previousSpotlight = null;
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

  if (!('IntersectionObserver' in window) || reduced.matches) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: .14 });
  document.querySelectorAll('[data-scroll-reveal]').forEach((element) => observer.observe(element));
}
