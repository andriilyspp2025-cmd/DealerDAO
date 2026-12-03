const libraries = {
  swiper: {
    style: 'https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.css',
    script: 'https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.js',
  },
  fancybox: {
    style: 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox.css',
    script: 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox.umd.js',
  },
};

function loadAsset(element, container) {
  return new Promise((resolve) => {
    const finish = (loaded) => {
      window.clearTimeout(timeout);
      if (!loaded) element.remove();
      resolve(loaded);
    };
    const timeout = window.setTimeout(() => finish(false), 8000);

    element.crossOrigin = 'anonymous';
    element.addEventListener('load', () => finish(true), { once: true });
    element.addEventListener('error', () => finish(false), { once: true });
    container.append(element);
  });
}

async function loadLibrary({ style, script }) {
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = style;

  const scriptTag = document.createElement('script');
  scriptTag.src = script;

  const results = await Promise.all([loadAsset(stylesheet, document.head), loadAsset(scriptTag, document.body)]);
  return results.every(Boolean);
}

export async function enhanceDesignGallery(gallery) {
  const [swiperReady, fancyboxReady] = await Promise.all([
    loadLibrary(libraries.swiper),
    loadLibrary(libraries.fancybox),
  ]);
  const Swiper = swiperReady ? window.Swiper : undefined;
  const Fancybox = fancyboxReady ? window.Fancybox : undefined;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (Fancybox) {
    Fancybox.bind(gallery, 'a[data-fancybox]', {
      animated: !motionPreference.matches,
      Carousel: { transition: motionPreference.matches ? false : 'fade' },
      Images: { zoom: true },
      Toolbar: {
        display: { left: ['infobar'], middle: [], right: ['toggleZoom', 'close'] },
      },
      caption: (_instance, slide) => slide.triggerEl?.querySelector('[data-gallery-caption]')?.textContent?.trim() ?? '',
    });
  }

  if (!Swiper) return;

  const slider = gallery.querySelector('[data-gallery-slider]');
  const controls = gallery.querySelector('[data-gallery-controls]');
  const previous = gallery.querySelector('[data-gallery-prev]');
  const next = gallery.querySelector('[data-gallery-next]');
  const pagination = gallery.querySelector('[data-gallery-pagination]');
  const toggle = gallery.querySelector('[data-gallery-autoplay]');
  const autoplaySettings = { delay: 5500, disableOnInteraction: false, pauseOnMouseEnter: true };

  gallery.dataset.enhanced = '';
  const swiper = new Swiper(slider, {
    slidesPerView: 1,
    spaceBetween: 16,
    speed: motionPreference.matches ? 0 : 350,
    rewind: true,
    breakpoints: {
      640: { slidesPerView: 2 },
      1024: { slidesPerView: 3 },
    },
    navigation: { prevEl: previous, nextEl: next },
    pagination: { el: pagination, clickable: true, bulletElement: 'button' },
    autoplay: { ...autoplaySettings, enabled: !motionPreference.matches },
    a11y: {
      prevSlideMessage: 'Previous image',
      nextSlideMessage: 'Next image',
      paginationBulletMessage: 'Go to image {{index}}',
    },
  });
  controls.hidden = false;
  const reflectAutoplay = () => {
    toggle.textContent = swiper.autoplay.running ? 'Pause autoplay' : 'Start autoplay';
  };
  swiper.on('autoplayStart autoplayStop', reflectAutoplay);
  reflectAutoplay();

  toggle.addEventListener('click', () => {
    if (swiper.autoplay.running) swiper.autoplay.stop();
    else swiper.autoplay.start();
  });
  gallery.addEventListener('focusin', (event) => {
    if ((slider.contains(event.target) || pagination.contains(event.target)) && swiper.autoplay.running) {
      swiper.autoplay.stop();
    }
  });
  motionPreference.addEventListener('change', ({ matches }) => {
    swiper.params.speed = matches ? 0 : 350;
    if (matches) swiper.autoplay.stop();
  });
}
