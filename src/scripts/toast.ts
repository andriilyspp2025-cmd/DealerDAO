let timeout: number | undefined;
let entrance: Animation | undefined;

export function showToast(message: string) {
  const toast = document.querySelector('[data-toast]');
  if (!toast) return;
  clearTimeout(timeout);
  entrance?.cancel();
  toast.replaceChildren(message);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    entrance = toast.animate?.([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], {
      duration: 170, easing: 'ease-out',
    });
  }
  timeout = window.setTimeout(() => toast.replaceChildren(), 2600);
}
