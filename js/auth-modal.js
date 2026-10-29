(() => {
  const modal = document.getElementById("auth-modal");
  if (!modal) return;

  const viewGuest = document.getElementById("auth-view-guest");
  const viewDashboard = document.getElementById("auth-view-dashboard");
  const fastRegForm = document.getElementById("fast-reg-form");
  const nicknameInput = document.getElementById("player-nickname");
  const btnRandomNick = document.getElementById("btn-random-nick");
  const nickStatus = document.getElementById("nick-availability-status");
  const btnQuickWeb3 = document.getElementById("btn-quick-web3");
  const btnQuickGoogle = document.getElementById("btn-quick-google");
  const statusBoxGuest = document.getElementById("auth-status-box");

  // Dashboard elements
  const dbNickname = document.getElementById("db-player-nickname");
  const dbPlayerId = document.getElementById("db-player-id");
  const dbWalletAddr = document.getElementById("db-player-wallet");
  const dbTierBadge = document.getElementById("db-tier-badge");
  const dbLimitText = document.getElementById("db-limit-text");
  const btnLogout = document.getElementById("btn-player-logout");

  // Stage 2 & 3 elements
  const btnEnable2fa = document.getElementById("btn-enable-2fa");
  const input2faCode = document.getElementById("input-2fa-code");
  const status2faMsg = document.getElementById("status-2fa-msg");
  const btnAddWhitelist = document.getElementById("btn-add-whitelist");
  const inputWhitelistAddr = document.getElementById("input-whitelist-addr");
  const whitelistList = document.getElementById("whitelist-active-items");
  const btnRunKycDemo = document.getElementById("btn-run-kyc-demo");
  const kycDemoStatus = document.getElementById("kyc-demo-status");

  // Sample Web3 Nicknames for Randomizer
  const randomNicks = [
    "CryptoKnight", "Alex_ETH", "VaultMaster", "Vortex_P2P",
    "SatoshiBlade", "CyberDealer", "NeonRoller", "ArbitrumAce"
  ];

  // Helper to read and persist player session
  const getSession = () => {
    try {
      return JSON.parse(localStorage.getItem("dealerdao_player_session") || "null");
    } catch {
      return null;
    }
  };

  const saveSession = (data) => {
    localStorage.setItem("dealerdao_player_session", JSON.stringify(data));
    renderState();
  };

  const clearSession = () => {
    localStorage.removeItem("dealerdao_player_session");
    renderState();
  };

  // Update navigation button and modal display based on login status
  const renderState = () => {
    const session = getSession();
    const navAuthBtns = document.querySelectorAll("[data-modal-target='auth-modal']");

    if (session && session.nickname) {
      // User is logged in: show dashboard in modal
      if (viewGuest) viewGuest.hidden = true;
      if (viewDashboard) viewDashboard.hidden = false;

      // Populate dashboard
      if (dbNickname) dbNickname.textContent = session.nickname;
      if (dbPlayerId) dbPlayerId.textContent = `#${session.id || "PLR-1082"}`;
      if (dbWalletAddr) dbWalletAddr.textContent = session.wallet || "0x98Fc4E255d491fEb9fD5b0A2E2A6e87De430F931";
      
      const tier = session.tier || "tier_0";
      const limit = session.dailyLimit || 100;

      if (dbTierBadge) {
        dbTierBadge.textContent = session.tierLabel || "Tier 0: Unverified";
        dbTierBadge.className = `player-tier-pill is-${tier}`;
      }

      if (dbLimitText) {
        dbLimitText.textContent = `Використано сьогодні: $0.00 / $${limit.toLocaleString("en-US")}.00 USDT`;
      }

      // Update Stepper in dashboard
      updateStepperUI(tier);

      // Update Nav buttons to show user badge
      navAuthBtns.forEach((btn) => {
        btn.innerHTML = `
          <span class="nav-player-pill">
            <span class="player-dot"></span>
            <span class="player-name">${session.nickname}</span>
            <span class="player-tier-badge">${session.tierLabel ? session.tierLabel.split(":")[0] : "Tier 0"}</span>
          </span>
        `;
        btn.classList.add("is-logged-in");
        btn.setAttribute("aria-label", `Профіль гравця ${session.nickname}`);
      });
    } else {
      // User is guest: show registration form
      if (viewGuest) viewGuest.hidden = false;
      if (viewDashboard) viewDashboard.hidden = true;

      // Restore Nav buttons to default text
      navAuthBtns.forEach((btn) => {
        btn.innerHTML = `<span>Увійти / Реєстрація</span>`;
        btn.classList.remove("is-logged-in");
        btn.setAttribute("data-i18n", "navSignIn");
      });
    }
  };

  const updateStepperUI = (tier) => {
    const step1 = document.getElementById("step-node-1");
    const step2 = document.getElementById("step-node-2");
    const step3 = document.getElementById("step-node-3");

    if (!step1 || !step2 || !step3) return;

    step1.className = "tier-step is-completed";

    if (tier === "tier_1") {
      step2.className = "tier-step is-active";
      step3.className = "tier-step is-locked";
    } else if (tier === "tier_2") {
      step2.className = "tier-step is-completed";
      step3.className = "tier-step is-active is-vip";
    } else {
      step2.className = "tier-step is-available";
      step3.className = "tier-step is-locked";
    }
  };

  // Randomize nickname
  if (btnRandomNick && nicknameInput) {
    btnRandomNick.addEventListener("click", () => {
      const random = randomNicks[Math.floor(Math.random() * randomNicks.length)];
      const num = Math.floor(10 + Math.random() * 90);
      nicknameInput.value = `${random}_${num}`;
      if (nickStatus) {
        nickStatus.textContent = "Нікнейм вільний ✓";
        nickStatus.className = "nick-status is-available";
      }
    });
  }

  // Real-time nickname check
  if (nicknameInput && nickStatus) {
    nicknameInput.addEventListener("input", () => {
      const val = nicknameInput.value.trim();
      if (val.length < 3) {
        nickStatus.textContent = "Мінімум 3 символи";
        nickStatus.className = "nick-status is-pending";
      } else {
        nickStatus.textContent = "Нікнейм вільний ✓";
        nickStatus.className = "nick-status is-available";
      }
    });
  }

  // 1-Click Web3 Login Simulation
  if (btnQuickWeb3) {
    btnQuickWeb3.addEventListener("click", () => {
      completeFastRegistration("MetaMask_User", "0x71C83e448bDE44aA0aFE21689b91950e9DAE319e", "UA");
    });
  }

  // 1-Click Google / Apple MPC Login Simulation
  if (btnQuickGoogle) {
    btnQuickGoogle.addEventListener("click", () => {
      completeFastRegistration("Google_Player", "0x98Fc4E255d491fEb9fD5b0A2E2A6e87De430F931", "UA");
    });
  }

  // Fast Registration form submission
  if (fastRegForm) {
    fastRegForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const nickname = nicknameInput ? nicknameInput.value.trim() : "";
      const countrySelect = document.getElementById("player-country");
      const ageCheck = document.getElementById("player-age-agree");
      const emailInput = document.getElementById("player-email");
      const email = emailInput ? emailInput.value.trim() : "";

      if (!nickname || nickname.length < 3) {
        showGuestStatus("Вкажіть нікнейм від 3 символів для відображення за столом.", "is-error");
        return;
      }

      if (!countrySelect || !countrySelect.value) {
        showGuestStatus("Будь ласка, оберіть вашу країну проживання зі списку.", "is-error");
        return;
      }

      if (!ageCheck || !ageCheck.checked) {
        showGuestStatus("Необхідно підтвердити, що вам є 18+ років та погодитися з правилами.", "is-error");
        return;
      }

      const generatedWallet = "0x" + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
      completeFastRegistration(nickname, generatedWallet, countrySelect.value, email);
    });
  }

  function completeFastRegistration(nickname, wallet, country, email = "") {
    const submitBtn = fastRegForm ? fastRegForm.querySelector("button[type='submit']") : null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <svg class="btn-icon animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
        <span>Створення захищеного MPC-ваулту...</span>
      `;
    }

    setTimeout(() => {
      const playerId = "PLR-" + Math.floor(10000 + Math.random() * 90000);
      const session = {
        id: playerId,
        nickname,
        country: country || "UA",
        email: email || null,
        wallet,
        tier: "tier_0",
        tierLabel: "Tier 0: Unverified",
        dailyLimit: 100,
        is2fa: false,
        feeWaiverEligible: Boolean(email)
      };

      saveSession(session);

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Акаунт готовий ✓</span>`;
      }
    }, 800);
  }

  function showGuestStatus(text, type) {
    if (!statusBoxGuest) return;
    statusBoxGuest.removeAttribute("hidden");
    statusBoxGuest.className = `auth-status-box ${type}`;
    statusBoxGuest.textContent = text;
    statusBoxGuest.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // Logout action
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      clearSession();
    });
  }

  // Stage 2: 2FA Activation Demo
  if (btnEnable2fa && input2faCode) {
    btnEnable2fa.addEventListener("click", () => {
      const code = input2faCode.value.trim();
      if (code.length !== 6 || !/^\d+$/.test(code)) {
        if (status2faMsg) {
          status2faMsg.removeAttribute("hidden");
          status2faMsg.className = "auth-inline-status is-error";
          status2faMsg.textContent = "Введіть 6-значний числовий код із Google Authenticator.";
        }
        return;
      }

      btnEnable2fa.disabled = true;
      btnEnable2fa.textContent = "Перевірка...";

      setTimeout(() => {
        const session = getSession() || { nickname: "Гравець" };
        session.is2fa = true;
        session.tier = "tier_1";
        session.tierLabel = "Tier 1: 2FA & Whitelist";
        session.dailyLimit = 2000;
        saveSession(session);

        if (status2faMsg) {
          status2faMsg.removeAttribute("hidden");
          status2faMsg.className = "auth-inline-status is-success";
          status2faMsg.innerHTML = `✅ <strong>2FA активовано!</strong> Ліміт підвищено до <strong>$2,000/добу</strong>. 🎁 0% комісії на перше виведення активовано!`;
        }
        btnEnable2fa.textContent = "2FA Активно ✓";
        btnEnable2fa.style.background = "#22c55e";
        btnEnable2fa.style.color = "#090909";
      }, 700);
    });
  }

  // Whitelist Address Add
  if (btnAddWhitelist && inputWhitelistAddr && whitelistList) {
    btnAddWhitelist.addEventListener("click", () => {
      const addr = inputWhitelistAddr.value.trim();
      if (!addr || addr.length < 20) {
        alert("Введіть коректну криптоадресу (Arbitrum One або TRC-20).");
        return;
      }

      const row = document.createElement("div");
      row.className = "whitelist-item-row";
      row.innerHTML = `
        <div class="whitelist-item-info">
          <code>${addr.slice(0, 10)}...${addr.slice(-6)}</code>
          <span class="whitelist-cooldown-badge">⏱ Охолодження: 23:59:59 (захист від злому)</span>
        </div>
        <span class="badge-pending">Обробка</span>
      `;
      whitelistList.appendChild(row);
      inputWhitelistAddr.value = "";
    });
  }

  // Stage 3: Sumsub Fast KYC Simulator
  if (btnRunKycDemo && kycDemoStatus) {
    btnRunKycDemo.addEventListener("click", () => {
      btnRunKycDemo.disabled = true;
      btnRunKycDemo.innerHTML = `
        <svg class="btn-icon animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
        <span>Ініціалізація Sumsub Liveness SDK...</span>
      `;

      setTimeout(() => {
        const session = getSession() || { nickname: "Гравець" };
        session.kyc = "verified_tier_2";
        session.tier = "tier_2";
        session.tierLabel = "Tier 2: Full Verified";
        session.dailyLimit = 50000;
        saveSession(session);

        kycDemoStatus.removeAttribute("hidden");
        kycDemoStatus.className = "auth-status-box is-success";
        kycDemoStatus.innerHTML = `
          <div style="font-weight: 700; margin-bottom: 4px;">🎉 Верифікацію успішно пройдено! (Sumsub ID Approved)</div>
          <p style="margin: 0; font-size: 0.85rem;">Присвоєно статус <strong>Tier 2: Full Verified (VIP)</strong>. Ліміт виведення: <strong>$50,000+ / добу</strong>. Доступні всі High-Roller кімнати платформи.</p>
        `;

        btnRunKycDemo.innerHTML = `<span>Верифіковано (Tier 2) ✓</span>`;
        btnRunKycDemo.style.background = "#22c55e";
        btnRunKycDemo.style.color = "#090909";
      }, 1500);
    });
  }

  // Initial render
  renderState();
})();
          showGuestStatus("Для резидентів США обов'язково оберіть ваш штат.", "is-error");
          return;
        }
        const selectedOption = selectUsState.options[selectUsState.selectedIndex];
        if (selectedOption && selectedOption.dataset.restricted === "true") {
          showGuestStatus("Реєстрація для обраного штату заборонена регуляторними обмеженнями.", "is-error");
          return;
        }
      }

      if (!ageCheck || !ageCheck.checked) {
        showGuestStatus("Необхідно підтвердити, що вам є 18+ років та погодитися з правилами.", "is-error");
        return;
      }

      const generatedWallet = "0x" + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
      const resolvedCountry = country === "US" && usState ? `US-${usState}` : country;
      completeFastRegistration(nickname, generatedWallet, resolvedCountry, email);
    });
  }

  function completeFastRegistration(nickname, wallet, country, email = "") {
    const submitBtn = fastRegForm ? fastRegForm.querySelector("button[type='submit']") : null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <svg class="btn-icon animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
        <span>Створення захищеного MPC-ваулту...</span>
      `;
    }

    setTimeout(() => {
      const playerId = "PLR-" + Math.floor(10000 + Math.random() * 90000);
      const session = {
        id: playerId,
        nickname,
        country: country || "UA",
        email: email || null,
        wallet,
        tier: "tier_0",
        tierLabel: "Tier 0: Unverified",
        dailyLimit: 100,
        is2fa: false,
        kyc: "none",
        feeWaiverEligible: Boolean(email)
      };

      saveSession(session);

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Акаунт готовий ✓</span>`;
      }
    }, 700);
  }

  function showGuestStatus(text, type) {
    if (!statusBoxGuest) return;
    statusBoxGuest.removeAttribute("hidden");
    statusBoxGuest.className = `auth-status-box ${type}`;
    statusBoxGuest.textContent = text;
    statusBoxGuest.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // Logout action
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      clearSession();
    });
  }

  // Stage 2: 2FA Activation Demo (Upgrades from Tier 0 to Tier 1: $2,000/day)
  if (btnEnable2fa && input2faCode) {
    btnEnable2fa.addEventListener("click", () => {
      const code = input2faCode.value.trim();
      if (code.length !== 6 || !/^\d+$/.test(code)) {
        if (status2faMsg) {
          status2faMsg.removeAttribute("hidden");
          status2faMsg.className = "auth-inline-status is-error";
          status2faMsg.textContent = "Введіть 6-значний числовий код із Google Authenticator.";
        }
        return;
      }

      btnEnable2fa.disabled = true;
      btnEnable2fa.textContent = "Перевірка...";

      setTimeout(() => {
        const session = getSession() || { nickname: "Гравець" };
        session.is2fa = true;
        // Only change tier if not already Tier 2 (KYC)
        if (session.tier !== "tier_2") {
          session.tier = "tier_1";
          session.tierLabel = "Tier 1: 2FA & Whitelist";
          session.dailyLimit = 2000;
        }
        saveSession(session);

        if (status2faMsg) {
          status2faMsg.removeAttribute("hidden");
          status2faMsg.className = "auth-inline-status is-success";
          status2faMsg.innerHTML = `✅ <strong>2FA активовано!</strong> Ліміт підвищено до <strong>$2,000/добу</strong>. 🎁 0% комісії на перше виведення активовано!`;
        }
        btnEnable2fa.textContent = "2FA Активно ✓";
        btnEnable2fa.style.background = "#22c55e";
        btnEnable2fa.style.color = "#090909";
      }, 700);
    });
  }

  // Whitelist Address Add
  if (btnAddWhitelist && inputWhitelistAddr && whitelistList) {
    btnAddWhitelist.addEventListener("click", () => {
      const addr = inputWhitelistAddr.value.trim();
      if (!addr || addr.length < 20) {
        alert("Введіть коректну криптоадресу (Arbitrum One або TRC-20).");
        return;
      }

      const row = document.createElement("div");
      row.className = "whitelist-item-row";
      row.innerHTML = `
        <div class="whitelist-item-info">
          <code>${addr.slice(0, 10)}...${addr.slice(-6)}</code>
          <span class="whitelist-cooldown-badge">⏱ Охолодження: 23:59:59 (захист від злому)</span>
        </div>
        <span class="badge-pending">Обробка</span>
      `;
      whitelistList.appendChild(row);
      inputWhitelistAddr.value = "";
    });
  }

  // Stage 3: Sumsub Fast KYC Simulator -> ЗБІЛЬШЕННЯ ЛІМІТУ САМЕ ПІСЛЯ KYC ДО $50,000+
  if (btnRunKycDemo) {
    btnRunKycDemo.addEventListener("click", () => {
      btnRunKycDemo.disabled = true;
      btnRunKycDemo.innerHTML = `
        <svg class="btn-icon animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10"/></svg>
        <span>Ініціалізація Sumsub Liveness SDK...</span>
      `;

      setTimeout(() => {
        const session = getSession() || { nickname: "Гравець" };
        session.kyc = "verified_tier_2";
        session.tier = "tier_2";
        session.tierLabel = "Tier 2: Full Verified (VIP)";
        // Збільшення ліміту саме після KYC:
        session.dailyLimit = 50000;
        saveSession(session);
      }, 1500);
    });
  }

  // Initial render on load
  renderState();
})();
