(() => {
  const modals = [...document.querySelectorAll(".modal-container")];
  if (!modals.length) {
    return;
  }

  let lastTrigger = null;
  let activeModal = null;

  // Знаходимо або динамічно створюємо оверлей/бекдроп
  let backdrop = document.getElementById("modal-backdrop") || document.querySelector(".modal-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.id = "modal-backdrop";
    backdrop.hidden = true;
    document.body.appendChild(backdrop);
  }

  const getFocusable = (modal) => {
    return modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
  };

  const setBackgroundInert = (value) => {
    ["main", ".site-header", ".site-footer"].forEach((selector) => {
      const el = document.querySelector(selector);
      if (el) {
        el.inert = value;
      }
    });
  };

  const closeModal = (modal) => {
    modal.hidden = true;
    activeModal = null;
    backdrop.hidden = true;
    document.body.classList.remove("modal-open");
    setBackgroundInert(false);
    if (lastTrigger) {
      lastTrigger.focus();
      lastTrigger = null;
    }
  };

  const openModal = (modal, trigger) => {
    modals.forEach((item) => {
      item.hidden = item !== modal;
    });
    lastTrigger = trigger;
    activeModal = modal;
    backdrop.hidden = false;
    document.body.classList.add("modal-open");
    setBackgroundInert(true);
    const closeBtn = modal.querySelector(".modal-close");
    if (closeBtn) {
      closeBtn.focus();
    }
  };

  // Клік на фоновий оверлей закриває активну модалку
  backdrop.addEventListener("click", () => {
    if (activeModal) {
      closeModal(activeModal);
    }
  });

  // Focus trap: фокус залишається в межах модалки
  document.addEventListener("keydown", (event) => {
    if (!activeModal || event.key !== "Tab") {
      return;
    }
    const focusable = [...getFocusable(activeModal)];
    if (!focusable.length) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  document.querySelectorAll("[data-modal-target]").forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      const modal = document.getElementById(trigger.dataset.modalTarget);
      if (!modal) {
        return;
      }
      event.preventDefault();
      openModal(modal, trigger);
    });
  });

  modals.forEach((modal) => {
}
    if (closeBtn) {
      closeBtn.addEventListener("click", () => closeModal(modal));
    }
    modal.querySelectorAll(".modal-primary, .modal-secondary").forEach((button) => {
      button.addEventListener("click", () => closeModal(modal));
    });
  });

  document.addEventListener("keydown", (event) => {
    if (!activeModal) {
      return;
    }
    if (event.key === "Escape") {
      closeModal(activeModal);
    }
  });
})();
