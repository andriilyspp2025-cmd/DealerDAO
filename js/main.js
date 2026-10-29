(() => {
  // Плавний скрол для якорів (дублює scroll-behavior: smooth для старих браузерів)
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      // Не скролити, якщо посилання відкриває модалку
      if (link.hasAttribute("data-modal-target")) {
        return;
      }

      const targetId = link.getAttribute("href").slice(1);
      if (!targetId) {
        return;
      }
      const target = document.getElementById(targetId);
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
    });
  });
})();
    });
  });
})();
