(() => {
  const form = document.getElementById("dealer-application-form");
  const bioInput = document.getElementById("dealer-bio");
  const bioCounter = document.getElementById("bio-char-count");
  const statusBox = document.getElementById("app-status-box");
  const submitBtn = document.getElementById("app-submit-btn");

  // Character Counter for Bio
  if (bioInput && bioCounter) {
    bioInput.addEventListener("input", () => {
      const len = bioInput.value.length;
      bioCounter.textContent = `${len} / 200`;
      if (len > 200) {
        bioCounter.style.color = "var(--color-error)";
      } else {
        bioCounter.style.color = "var(--color-muted)";
      }
    });
  }

  // Interactive Quiz evaluation
  const quizCards = document.querySelectorAll(".quiz-card");
  quizCards.forEach((card) => {
    const options = card.querySelectorAll(".quiz-option");
    options.forEach((opt) => {
      const input = opt.querySelector("input[type='radio']");
      if (input) {
        input.addEventListener("change", () => {
          options.forEach((o) => {
            o.classList.remove("is-correct", "is-incorrect");
          });
          const isCorrect = input.dataset.correct === "true";
          if (isCorrect) {
            opt.classList.add("is-correct");
          } else {
            opt.classList.add("is-incorrect");
          }
        });
      }
    });
  });

  // Stepper smooth scroll
  const stepperButtons = document.querySelectorAll(".stepper-step");
  stepperButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        stepperButtons.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
      }
    });
  });

  // Highlight current stepper section on scroll
  const observerOptions = {
    root: null,
    rootMargin: "-20% 0px -70% 0px",
    threshold: 0
  };

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        stepperButtons.forEach((btn) => {
          btn.classList.toggle("is-active", btn.dataset.target === id);
        });
      }
    });
  }, observerOptions);

  document.querySelectorAll(".app-card[id]").forEach((section) => {
    sectionObserver.observe(section);
  });

  // Form submission handler
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      // Check Provably Fair agreements (all must be 'yes')
      const pfRadios = ["pf-q1", "pf-q2", "pf-q3", "pf-q4"];
      let allPfYes = true;
      pfRadios.forEach((name) => {
        const selected = form.querySelector(`input[name="${name}"]:checked`);
        if (!selected || selected.value !== "yes") {
          allPfYes = false;
        }
      });

      if (!allPfYes) {
        if (statusBox) {
          statusBox.removeAttribute("hidden");
          statusBox.className = "app-status-box is-error";
          statusBox.textContent = "Для схвалення анкети необхідно підтвердити згоду з усіма 4 пунктами Provably Fair та незмінності результатів.";
          statusBox.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }

      // Check Quiz answers
      const quizQuestions = ["quiz-q1", "quiz-q2", "quiz-q3"];
      let allQuizCorrect = true;
      quizQuestions.forEach((name) => {
        const selected = form.querySelector(`input[name="${name}"]:checked`);
        if (!selected || selected.dataset.correct !== "true") {
          allQuizCorrect = false;
        }
      });

      if (!allQuizCorrect) {
        if (statusBox) {
          statusBox.removeAttribute("hidden");
          statusBox.className = "app-status-box is-error";
          statusBox.textContent = "Будь ласка, перевірте відповіді у тесті на знання правил (Секція 8). Всі відповіді мають бути правильними.";
          statusBox.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }

      // Check 6 mandatory legal agreements
      const legalChecks = form.querySelectorAll(".legal-item input[type='checkbox']");
      let allLegalChecked = true;
      legalChecks.forEach((chk) => {
        if (!chk.checked) allLegalChecked = false;
      });

      if (!allLegalChecked) {
        if (statusBox) {
          statusBox.removeAttribute("hidden");
          statusBox.className = "app-status-box is-error";
          statusBox.textContent = "Ви повинні погодитися з усіма юридичними умовами та правилами платформи (Секція 4).";
          statusBox.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        return;
      }

      // Simulate submission
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.style.opacity = "0.7";
        submitBtn.innerHTML = `
          <svg class="btn-icon animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
          <span>Обробка анкети...</span>
        `;
      }

      setTimeout(() => {
        const appId = "DLR-" + Math.floor(1000 + Math.random() * 9000);
        if (statusBox) {
          statusBox.removeAttribute("hidden");
          statusBox.className = "app-status-box is-success";
          statusBox.innerHTML = `
            <div style="font-size: 1.15rem; font-weight: 700; margin-bottom: 8px;">🎉 Анкету успішно надіслано!</div>
            <p style="margin: 0 0 6px;">Ваш реєстраційний номер: <strong style="color: #fff; letter-spacing: 0.05em;">#${appId}</strong></p>
            <p style="margin: 0; font-size: 0.85rem; opacity: 0.9;">Модератор перевірить ваші технічні дані протягом 24 годин. Сповіщення надійде у вибраний канал зв'язку.</p>
          `;
          statusBox.scrollIntoView({ behavior: "smooth", block: "center" });
        }

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.style.opacity = "1";
          submitBtn.innerHTML = `<span>Анкету надіслано (#${appId})</span>`;
          submitBtn.classList.remove("button-gold");
          submitBtn.style.background = "#22c55e";
          submitBtn.style.borderColor = "#22c55e";
          submitBtn.style.color = "#090909";
        }

        // Mark stepper as all done
        stepperButtons.forEach((b) => b.classList.add("is-done"));
      }, 1500);
    });
  }
})();
          statusBox.textContent = "Будь ласка, перевірте відповіді у тесті на знання правил (Секція 8). Всі відповіді мають бути правильними.";
          const sec = document.getElementById("sec-quiz");
          if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }

      // Simulate submission
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.style.opacity = "0.7";
        submitBtn.innerHTML = `
          <svg class="btn-icon animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
          <span>Обробка анкети...</span>
        `;
      }

      setTimeout(() => {
        const appId = "DLR-" + Math.floor(1000 + Math.random() * 9000);
        if (statusBox) {
          statusBox.removeAttribute("hidden");
          statusBox.className = "app-status-box is-success";
          statusBox.innerHTML = `
            <div style="font-size: 1.15rem; font-weight: 700; margin-bottom: 8px;">🎉 Анкету успішно надіслано!</div>
            <p style="margin: 0 0 6px;">Ваш реєстраційний номер: <strong style="color: #fff; letter-spacing: 0.05em;">#${appId}</strong></p>
            <p style="margin: 0; font-size: 0.85rem; opacity: 0.9;">Модератор перевірить ваші технічні дані протягом 24 годин. Сповіщення надійде у вибраний канал зв'язку.</p>
          `;
          statusBox.scrollIntoView({ behavior: "smooth", block: "center" });
        }

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.style.opacity = "1";
          submitBtn.innerHTML = `<span>Анкету надіслано (#${appId})</span>`;
          submitBtn.classList.remove("button-gold");
          submitBtn.style.background = "#22c55e";
          submitBtn.style.borderColor = "#22c55e";
          submitBtn.style.color = "#090909";
        }

        // Mark stepper as all done
        stepperButtons.forEach((b) => b.classList.add("is-done"));
      }, 1500);
    });
  }
})();
