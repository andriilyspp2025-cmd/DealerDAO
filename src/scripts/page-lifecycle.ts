let page = new AbortController();

document.addEventListener('astro:before-swap', () => {
  page.abort();
  page = new AbortController();
});

export function onPageLoad(initialize: (signal: AbortSignal) => void) {
  let initialized: AbortSignal | undefined;
  document.addEventListener('astro:page-load', () => {
    if (initialized === page.signal) return;
    initialized = page.signal;
    initialize(page.signal);
  });
}
