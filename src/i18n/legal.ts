import { onPageLoad } from '../scripts/page-lifecycle';

let initialized = false;

/**
 * Legal document language switcher.
 *
 * Every policy page renders both document versions (UA + EN) inside two
 * <article data-legal-version> blocks. This module shows the right one for
 * the current language (localStorage `dealerdao_lang`) and reacts to the
 * `dealerdao:langchange` event. Containers with data-legal-switcher carry
 * data-i18n-ignore, so the general static-content walker skips them.
 */
export function initLegalDocSwitcher() {
  if (initialized) return;
  initialized = true;

  onPageLoad((signal) => {
    const containers = document.querySelectorAll<HTMLElement>('[data-legal-switcher]');
    if (!containers.length) return;

    const apply = () => {
      const lang = localStorage.getItem('dealerdao_lang') === 'uk' ? 'uk' : 'en';
      containers.forEach((container) => {
        container.querySelectorAll<HTMLElement>('[data-legal-version]').forEach((article) => {
          article.hidden = article.getAttribute('data-legal-version') !== lang;
        });
      });
    };

    apply();
    window.addEventListener('dealerdao:langchange', apply, { signal });
  });
}
