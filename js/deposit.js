(() => {
  const modal = document.getElementById("deposit-modal");
  if (!modal) return;

  const tabBtns = modal.querySelectorAll(".deposit-tab-btn");
  const tabPanes = modal.querySelectorAll(".deposit-tab-pane");
  const amountInput = modal.getElementById ? modal.getElementById("deposit-amount-input") : document.getElementById("deposit-amount-input");
  const presetBtns = modal.querySelectorAll(".deposit-preset-btn");
  const submitBtn = document.getElementById("deposit-submit-btn");
  const submitText = submitBtn?.querySelector(".deposit-submit-text");
  const copyBtn = document.getElementById("deposit-copy-btn");
  const copyText = document.getElementById("deposit-copy-text");
  const addressText = document.getElementById("deposit-address-text");
  const form = document.getElementById("deposit-card-form");
  const statusMsg = document.getElementById("deposit-status-msg");

  const isUk = () => document.documentElement.lang === "uk";

  const updateSubmitText = (amount) => {
    if (!submitText) return;
    const cleanAmount = parseInt(amount, 10) || 0;
    if (isUk()) {
      submitText.textContent = `Внести депозит ${cleanAmount} USDT`;
    } else {
      submitText.textContent = `Deposit ${cleanAmount} USDT`;
    }
  };

  // Tab switching
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetTab = btn.getAttribute("data-deposit-tab");

      tabBtns.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("is-active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });

      tabPanes.forEach((pane) => {
        const paneId = pane.id;
        const matches = paneId === `deposit-tab-${targetTab}`;
        pane.classList.toggle("is-active", matches);
        if (matches) {
          pane.removeAttribute("hidden");
        } else {
          pane.setAttribute("hidden", "");
        }
      });
    });
  });

  // Preset buttons
  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const amount = btn.getAttribute("data-amount");
      if (amountInput) {
        amountInput.value = amount;
      }
      presetBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      updateSubmitText(amount);
    });
  });

  // Amount input listener
  if (amountInput) {
    amountInput.addEventListener("input", (e) => {
      const val = e.target.value;
      presetBtns.forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-amount") === val);
      });
      updateSubmitText(val);
    });
  }

  // Copy address to clipboard
  if (copyBtn && addressText) {
    copyBtn.addEventListener("click", async () => {
      const address = addressText.textContent.trim();
      try {
        await navigator.clipboard.writeText(address);
      } catch (_) {
        // Fallback for older browsers
        const temp = document.createElement("textarea");
        temp.value = address;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
      }

      if (copyText) {
        const prevText = copyText.textContent;
        copyText.textContent = isUk() ? "Скопійовано! ✓" : "Copied! ✓";
        copyBtn.classList.add("is-copied");
        setTimeout(() => {
          copyText.textContent = prevText;
          copyBtn.classList.remove("is-copied");
        }, 2000);
      }
    });
  }

  // Form submit (simulated payment gateway)
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const amount = amountInput?.value || "100";
      const selectedMethod = form.querySelector('input[name="pay-method"]:checked')?.value || "card";

      if (statusMsg) {
        statusMsg.removeAttribute("hidden");
        statusMsg.className = "deposit-status-msg is-loading";
        statusMsg.textContent = isUk()
          ? `Обробка платежу ${amount} USDT через ${selectedMethod}... Захищений шлюз відкрито.`
          : `Processing ${amount} USDT via ${selectedMethod}... Secure gateway opened.`;

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.style.opacity = "0.7";
        }

        setTimeout(() => {
          statusMsg.className = "deposit-status-msg is-success";
          statusMsg.textContent = isUk()
            ? `Депозит ${amount} USDT успішно підтверджено! Кошти зараховано у ваш MPC-ваулт.`
            : `Deposit of ${amount} USDT confirmed! Funds added to your MPC vault.`;

          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.style.opacity = "1";
          }
        }, 1600);
      }
    });
  }

  // Language change listener to update dynamic texts
  window.addEventListener("languagechange", () => {
    if (amountInput) {
      updateSubmitText(amountInput.value);
    }
  });

  // Close mobile menu if open when clicking a deposit button
  document.querySelectorAll('[data-modal-target="deposit-modal"]').forEach((btn) => {
    btn.addEventListener("click", () => {
      const mobileMenu = document.querySelector("#main-menu.is-open");
      if (mobileMenu) {
        mobileMenu.classList.remove("is-open");
        const toggle = document.querySelector(".menu-toggle");
        if (toggle) {
          toggle.setAttribute("aria-expanded", "false");
        }
      }
      if (statusMsg) {
        statusMsg.setAttribute("hidden", "");
      }
    });
  });
})();
