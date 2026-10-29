(() => {
  const searchInput = document.getElementById("faq-search");
  const clearBtn = document.getElementById("faq-search-clear");
  const catButtons = document.querySelectorAll(".faq-cat-btn");
  const groups = document.querySelectorAll(".faq-group");
  const items = document.querySelectorAll(".faq-item");
  const noResults = document.getElementById("faq-no-results");
  const resetBtn = document.getElementById("faq-reset-btn");

  let currentCategory = "all";
  let currentSearch = "";

  const applyFilters = () => {
    let totalVisible = 0;
    const query = currentSearch.trim().toLowerCase();

    groups.forEach((group) => {
      const groupCategory = group.getAttribute("data-category");
      const groupItems = group.querySelectorAll(".faq-item");
      let visibleInGroup = 0;

      groupItems.forEach((item) => {
        const itemCategory = item.getAttribute("data-category") || groupCategory;
        const matchesCategory = currentCategory === "all" || itemCategory === currentCategory;

        let matchesSearch = true;
        if (query) {
          const questionText = item.querySelector(".faq-question")?.textContent.toLowerCase() || "";
          const answerText = item.querySelector(".faq-answer")?.textContent.toLowerCase() || "";
          matchesSearch = questionText.includes(query) || answerText.includes(query);
        }

        const isVisible = matchesCategory && matchesSearch;
        if (isVisible) {
          item.removeAttribute("hidden");
          visibleInGroup++;
          totalVisible++;
          // Auto-expand on search match so users immediately see answers
          if (query) {
            item.setAttribute("open", "");
          }
        } else {
          item.setAttribute("hidden", "");
        }
      });

      if (visibleInGroup > 0) {
        group.removeAttribute("hidden");
      } else {
        group.setAttribute("hidden", "");
      }
    });

    if (noResults) {
      if (totalVisible === 0) {
        noResults.removeAttribute("hidden");
      } else {
        noResults.setAttribute("hidden", "");
      }
    }
  };

  // Search input handler
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      currentSearch = e.target.value;
      if (clearBtn) {
        if (currentSearch) {
          clearBtn.removeAttribute("hidden");
        } else {
          clearBtn.setAttribute("hidden", "");
        }
      }
      applyFilters();
    });
  }

  // Clear button handler
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (searchInput) {
        searchInput.value = "";
        searchInput.focus();
      }
      currentSearch = "";
      clearBtn.setAttribute("hidden", "");
      applyFilters();
    });
  }

  // Category buttons handler
  catButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const category = btn.getAttribute("data-category");
      if (!category) return;

      currentCategory = category;
      catButtons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("is-active", isActive);
        b.setAttribute("aria-pressed", String(isActive));
      });

      applyFilters();
    });
  });

  // Reset button in no-results state
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      currentCategory = "all";
      currentSearch = "";
      if (searchInput) searchInput.value = "";
      if (clearBtn) clearBtn.setAttribute("hidden", "");

      catButtons.forEach((btn) => {
        const isAll = btn.getAttribute("data-category") === "all";
        btn.classList.toggle("is-active", isAll);
        btn.setAttribute("aria-pressed", String(isAll));
      });

      applyFilters();
      if (searchInput) searchInput.focus();
    });
  }

  // Check URL hash for direct links (e.g., faq.html#faq-q2)
  const handleHash = () => {
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      try {
        const target = document.querySelector(hash);
        if (target && target.classList.contains("faq-item")) {
          // Switch to category of this item if needed
          const cat = target.getAttribute("data-category");
          if (cat && currentCategory !== "all" && currentCategory !== cat) {
            currentCategory = "all";
            catButtons.forEach((b) => {
              const isAll = b.getAttribute("data-category") === "all";
              b.classList.toggle("is-active", isAll);
              b.setAttribute("aria-pressed", String(isAll));
            });
            applyFilters();
          }
          target.setAttribute("open", "");
          setTimeout(() => {
            target.scrollIntoView({ behavior: "smooth", block: "center" });
            const questionBtn = target.querySelector(".faq-question");
            if (questionBtn) questionBtn.focus();
          }, 150);
        }
      } catch (_) {}
    }
  };

  window.addEventListener("hashchange", handleHash);
  handleHash();
})();
