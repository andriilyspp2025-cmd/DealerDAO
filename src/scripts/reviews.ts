import { loadLibrary } from './design-gallery.js';

type Review = { quote: string; author: string; role: string };

function isReview(review: unknown): review is Review {
  return typeof review === 'object' && review !== null
    && ['quote', 'author', 'role'].every((key) => {
      const value = (review as Record<string, unknown>)[key];
      return typeof value === 'string' && value.trim().length > 0;
    });
}

async function loadReviews(list: HTMLElement, source: string, signal: AbortSignal) {
  const timeout = new AbortController();
  const abort = () => timeout.abort();
  const timer = window.setTimeout(abort, 6000);
  signal.addEventListener('abort', abort, { once: true });
  try {
    const response = await fetch(source, { signal: timeout.signal });
    if (!response.ok) return;
    const { reviews } = await response.json();
    if (signal.aborted || !Array.isArray(reviews) || reviews.length < 6 || reviews.length > 8 || !reviews.every(isReview)) return;
    const template = list.firstElementChild;
    if (!template) return;

    const slides = reviews.map((review) => {
      const slide = template.cloneNode(true) as HTMLElement;
      slide.querySelector('blockquote')!.textContent = review.quote;
      slide.querySelector('strong')!.textContent = review.author;
      slide.querySelector('figcaption span')!.textContent = review.role;
      return slide;
    });
    list.replaceChildren(...slides);
  } catch {
    // The server-rendered copy remains available if the JSON cannot be loaded.
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}

export async function enhanceReviews(root: HTMLElement, signal: AbortSignal) {
  const slider = root.querySelector<HTMLElement>('[data-review-slider]')!;
  const list = root.querySelector<HTMLElement>('[data-review-list]')!;
  const controls = root.querySelector<HTMLElement>('[data-review-controls]')!;
  const pagination = root.querySelector<HTMLElement>('[data-review-pagination]')!;
  const toggle = root.querySelector<HTMLButtonElement>('[data-review-autoplay]')!;
  const toggleLabel = toggle.querySelector<HTMLElement>('[data-review-autoplay-label]')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  const [ready] = await Promise.all([
    loadLibrary('swiper'),
    loadReviews(list, root.dataset.source!, signal),
  ]);
  const Swiper = (window as Window & { Swiper?: typeof import('swiper').default }).Swiper;
  if (!ready || signal.aborted || !Swiper) return;

  root.dataset.enhanced = '';
  const swiper = new Swiper(slider, {
    slidesPerView: 1,
    spaceBetween: 16,
    speed: motion.matches ? 0 : 380,
    rewind: true,
    breakpoints: { 640: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } },
    navigation: {
      prevEl: root.querySelector<HTMLElement>('[data-review-prev]'),
      nextEl: root.querySelector<HTMLElement>('[data-review-next]'),
    },
    pagination: { el: pagination, clickable: true, bulletElement: 'button' },
    autoplay: { delay: 6000, disableOnInteraction: false, pauseOnMouseEnter: true },
    a11y: {
      prevSlideMessage: 'Previous review',
      nextSlideMessage: 'Next review',
      paginationBulletMessage: 'Go to review {{index}}',
    },
  });
  controls.hidden = false;

  const reflectAutoplay = () => {
    const playing = swiper.autoplay.running;
    toggle.toggleAttribute('data-playing', playing);
    toggleLabel.textContent = playing ? 'Pause autoplay' : 'Start autoplay';
    toggle.disabled = motion.matches;
  };
  if ('IntersectionObserver' in window && !motion.matches) {
    const visibility = new IntersectionObserver(([entry]) => {
      if (!swiper.autoplay.running) return;
      if (entry.isIntersecting) swiper.autoplay.resume();
      else swiper.autoplay.pause();
    });
    visibility.observe(slider);
    signal.addEventListener('abort', () => visibility.disconnect(), { once: true });
    swiper.autoplay.pause();
  }
  swiper.on('autoplayStart autoplayStop', reflectAutoplay);
  if (motion.matches) swiper.autoplay.stop();
  reflectAutoplay();

  toggle.addEventListener('click', () => {
    if (swiper.autoplay.running) swiper.autoplay.stop();
    else if (!motion.matches) swiper.autoplay.start();
  }, { signal });
  root.addEventListener('focusin', (event) => {
    if (event.target !== toggle && swiper.autoplay.running) swiper.autoplay.stop();
  }, { signal });
  motion.addEventListener('change', ({ matches }) => {
    swiper.params.speed = matches ? 0 : 380;
    if (matches) swiper.autoplay.stop();
    reflectAutoplay();
  }, { signal });
  signal.addEventListener('abort', () => swiper.destroy(true, true), { once: true });
}
