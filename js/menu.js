(() => {
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.querySelector("#main-menu");
  if (!toggle || !menu) {
    return;
  }

  const isUk = () => document.documentElement.lang === "uk";

  const updateToggleAria = (isOpen) => {
    if (isOpen) {
      toggle.setAttribute("aria-label", isUk() ? "Закрити меню" : "Close menu");
    } else {
      toggle.setAttribute("aria-label", isUk() ? "Відкрити меню" : "Open menu");
    }
  };

  const closeMenu = () => {
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    updateToggleAria(false);
  };

  toggle.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
    updateToggleAria(isOpen);
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 768 && menu.classList.contains("is-open")) {
      closeMenu();
    }
  });

  window.addEventListener("languagechange", () => {
    updateToggleAria(menu.classList.contains("is-open"));
  });
})();
