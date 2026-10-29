(() => {
  const form = document.getElementById("contact-form");
  const statusEl = document.getElementById("contact-status");
  const submitBtn = document.getElementById("contact-submit");

  if (!form || !statusEl) {
    return;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = form.querySelector("#contact-name")?.value.trim() || "";
    const email = form.querySelector("#contact-email")?.value.trim() || "";
    const reason = form.querySelector("#contact-reason")?.value || "";
    const message = form.querySelector("#contact-message")?.value.trim() || "";

    if (!name || !email || !reason || !message) {
      statusEl.className = "contact-status is-error";
      statusEl.hidden = false;
      const isUk = document.documentElement.lang === "uk";
      statusEl.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <span>${isUk ? "Будь ласка, заповніть усі обов'язкові поля." : "Please fill out all required fields."}</span>
      `;
      return;
    }

    // Disable button during submission simulation
    if (submitBtn) {
      submitBtn.disabled = true;
    }

    setTimeout(() => {
      statusEl.className = "contact-status is-success";
      statusEl.hidden = false;
      const isUk = document.documentElement.lang === "uk";
      statusEl.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <span>${isUk ? `Дякуємо, ${name}! Ваше повідомлення надіслано. Ми зв'яжемося з вами найближчим часом.` : `Thank you, ${name}! Your message has been sent. We will get back to you shortly.`}</span>
      `;

      form.reset();
      if (submitBtn) {
        submitBtn.disabled = false;
      }

      statusEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 400);
  });
})();
