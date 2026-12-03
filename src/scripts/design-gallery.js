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

export async function loadLibrary(name) {
  const { style, script } = libraries[name];
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = style;

  const scriptTag = document.createElement('script');
  scriptTag.src = script;
  const results = await Promise.all([loadAsset(stylesheet, document.head), loadAsset(scriptTag, document.body)]);
  return results.every(Boolean);
}

export function whenNear(element, enhance) {
  if (!('IntersectionObserver' in window)) {
    void enhance();
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    void enhance();
  }, { rootMargin: '320px' });
  observer.observe(element);
}

export async function enhanceDesignGallery(gallery) {
  if (!(await loadLibrary('fancybox')) || !window.Fancybox) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const selector = 'a[data-fancybox]';

  function bindGallery() {
    window.Fancybox.unbind(gallery, selector);
    window.Fancybox.bind(gallery, selector, {
      animated: !motion.matches,
      showClass: motion.matches ? false : 'f-fadeIn',
      hideClass: motion.matches ? false : 'f-fadeOut',
      Carousel: { transition: motion.matches ? false : 'fade' },
      Images: { zoom: !motion.matches },
      Fullscreen: { autoStart: false },
      placeFocusBack: false,
      on: {
        destroy(instance) {
          const trigger = instance.option('triggerEl');
          if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
        },
      },
      Toolbar: {
        display: { left: ['infobar'], middle: [], right: ['fullscreen', 'toggleZoom', 'close'] },
      },
      caption: (_instance, slide) => slide.triggerEl?.querySelector('[data-gallery-caption]')?.textContent?.trim() ?? '',
    });
  }

  bindGallery();
  motion.addEventListener('change', bindGallery);
  gallery.dataset.enhanced = '';
}
