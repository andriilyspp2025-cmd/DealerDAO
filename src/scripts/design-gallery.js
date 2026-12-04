const libraries = {
  swiper: {
    global: 'Swiper',
    style: 'https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.css',
    script: 'https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.js',
  },
  fancybox: {
    global: 'Fancybox',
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

const loadedScripts = new Map();

function libraryScript(name, source, global) {
  if (window[global]) return Promise.resolve(true);
  const pending = loadedScripts.get(name);
  if (pending?.element.isConnected) return pending.ready;

  const element = document.createElement('script');
  element.src = source;
  const ready = loadAsset(element, document.head);
  loadedScripts.set(name, { element, ready });
  return ready;
}

export async function loadLibrary(name) {
  const { style, script, global } = libraries[name];
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = style;

  const results = await Promise.all([loadAsset(stylesheet, document.head), libraryScript(name, script, global)]);
  return results.every(Boolean);
}

export function whenNear(element, enhance, signal, rootMargin = '320px') {
  if (!('IntersectionObserver' in window)) {
    void enhance();
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    if (signal.aborted || !entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    void enhance();
  }, { rootMargin });
  observer.observe(element);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}

export async function enhanceDesignGallery(gallery, signal) {
  if (!(await loadLibrary('fancybox')) || signal.aborted || !window.Fancybox) return;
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
          if (!signal.aborted && trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
        },
      },
      Toolbar: {
        display: { left: ['infobar'], middle: [], right: ['fullscreen', 'toggleZoom', 'close'] },
      },
      caption: (_instance, slide) => slide.triggerEl?.querySelector('[data-gallery-caption]')?.textContent?.trim() ?? '',
    });
  }

  bindGallery();
  motion.addEventListener('change', bindGallery, { signal });
  signal.addEventListener('abort', () => {
    window.Fancybox.unbind(gallery, selector);
    const instance = window.Fancybox.getInstance();
    if (instance && gallery.contains(instance.option('triggerEl'))) instance.destroy();
  }, { once: true });
  gallery.dataset.enhanced = '';
}
