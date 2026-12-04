const hex = '0123456789abcdef';
const frames = 6;
const frameDuration = 32;

export function initScramble(signal: AbortSignal) {
  if (!CSS.supports('content', '"x" / ""')) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const precisePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const targets = document.querySelectorAll<HTMLElement>('[data-scramble]');
  if (!targets.length) return;

  type Animation = { text: string; positions: number[]; hex: boolean; dark: boolean; start: number; last: number };
  const running = new Map<HTMLElement, Animation>();
  let frame = 0;

  function restore(element: HTMLElement) {
    element.removeAttribute('data-scramble-frame');
    element.style.removeProperty('--scramble-ink');
    running.delete(element);
  }

  function tick(now: number) {
    frame = 0;
    const dark = document.documentElement.classList.contains('dark');
    for (const [element, animation] of running) {
      const index = Math.floor((now - animation.start) / frameDuration);
      if (index >= frames || dark !== animation.dark || !element.isConnected || element.textContent?.trim() !== animation.text) {
        restore(element);
        continue;
      }
      if (index === animation.last) continue;
      animation.last = index;

      const text = animation.text.split('');
      const alphabet = animation.hex ? hex : hex.slice(0, 10);
      const settled = Math.floor(animation.positions.length * index / frames);
      for (const position of animation.positions.slice(settled)) {
        text[position] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
      element.dataset.scrambleFrame = text.join('');
    }
    if (running.size) frame = requestAnimationFrame(tick);
  }

  function play(element: HTMLElement) {
    if (motion.matches || running.has(element)) return;
    const text = element.textContent?.trim() ?? '';
    const isHash = /^0x/i.test(text);
    const positions = [...text.matchAll(isHash ? /[0-9a-f]/gi : /\d/g)]
      .map((match) => match.index!)
      .filter((index) => !isHash || index >= 2);
    if (!positions.length) return;

    element.style.setProperty('--scramble-ink', getComputedStyle(element).color);
    running.set(element, {
      text,
      positions,
      hex: isHash,
      dark: document.documentElement.classList.contains('dark'),
      start: performance.now(),
      last: -1,
    });
    if (!frame) frame = requestAnimationFrame(tick);
  }

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer?.unobserve(entry.target);
        play(entry.target as HTMLElement);
      }
    }, { threshold: .35 })
    : null;

  if (!motion.matches) targets.forEach((element) => observer?.observe(element));

  document.addEventListener('pointerover', (event) => {
    if (!precisePointer.matches || event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
    const element = event.target.closest<HTMLElement>('[data-scramble]');
    if (element && !(event.relatedTarget instanceof Node && element.contains(event.relatedTarget))) play(element);
  }, { passive: true, signal });

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    observer?.disconnect();
    for (const element of running.keys()) restore(element);
  }

  motion.addEventListener('change', ({ matches }) => {
    if (matches) stop();
    else targets.forEach((element) => observer?.observe(element));
  }, { signal });
  signal.addEventListener('abort', stop, { once: true });
}
