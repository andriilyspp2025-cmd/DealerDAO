(() => {
  'use strict';

  function initLegalTabs() {
    const tabButtons = document.querySelectorAll('.legal-tab-btn');
    const panels = document.querySelectorAll('.legal-panel');

    if (!tabButtons.length || !panels.length) return;

    function activateTab(targetId, updateHash = true) {
      if (!targetId) return;
      const cleanId = targetId.replace(/^#/, '');

      let matchedBtn = null;
      let matchedPanel = null;

      tabButtons.forEach(btn => {
        const isMatch = btn.getAttribute('data-target') === cleanId || btn.getAttribute('href') === `#${cleanId}`;
        btn.classList.toggle('is-active', isMatch);
        btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
        if (isMatch) matchedBtn = btn;
      });

      panels.forEach(panel => {
        const isMatch = panel.id === `legal-panel-${cleanId}` || panel.id === cleanId;
        if (isMatch) {
          panel.removeAttribute('hidden');
          matchedPanel = panel;
        } else {
          panel.setAttribute('hidden', '');
        }
      });

      if (matchedBtn && updateHash) {
        history.replaceState(null, '', `#${cleanId}`);
      }

      if (matchedBtn && typeof matchedBtn.scrollIntoView === 'function') {
        matchedBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }

    tabButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = btn.getAttribute('data-target') || (btn.getAttribute('href') || '').replace('#', '');
        activateTab(targetId, true);
      });

      // Keyboard navigation
      btn.addEventListener('keydown', (e) => {
        const tabsArray = Array.from(tabButtons);
        const index = tabsArray.indexOf(btn);

        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = tabsArray[(index + 1) % tabsArray.length];
          next.focus();
          next.click();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const prev = tabsArray[(index - 1 + tabsArray.length) % tabsArray.length];
          prev.focus();
          prev.click();
        }
      });
    });

    // Check URL hash on load
    const currentHash = window.location.hash;
    if (currentHash) {
      activateTab(currentHash, false);
    } else {
      activateTab('terms', false);
    }

    // Listen to hash changes (e.g., clicking footer links)
    window.addEventListener('hashchange', () => {
      if (window.location.hash) {
        activateTab(window.location.hash, false);
      }
    });

    // Copy link buttons
    document.querySelectorAll('.btn-copy-doc-link').forEach(copyBtn => {
      copyBtn.addEventListener('click', () => {
        const url = window.location.href;
        navigator.clipboard.writeText(url).then(() => {
          const originalText = copyBtn.innerHTML;
          copyBtn.innerHTML = '<span>Скопійовано ✓</span>';
          setTimeout(() => {
            copyBtn.innerHTML = originalText;
          }, 2000);
        }).catch(() => {
          // fallback
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLegalTabs);
  } else {
    initLegalTabs();
  }
})();
