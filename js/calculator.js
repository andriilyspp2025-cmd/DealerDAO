(() => {
  const form = document.querySelector("#calculator-form");
  if (!form) {
    return;
  }

  const minBet = form.querySelector("#min-bet");
  const maxBet = form.querySelector("#max-bet");
  const calculateButton = form.querySelector("#calculate-button");
  const bankrollOutput = document.querySelector("#recommended-bankroll");
  const bufferOutput = document.querySelector("#risk-buffer");

  if (!minBet || !maxBet || !calculateButton || !bankrollOutput || !bufferOutput) {
    return;
  }

  const profiles = {
    conservative: { buffer: 35 },
    balanced: { buffer: 25 },
    aggressive: { buffer: 15 }
  };

  const getNumber = (input) => parseFloat(input.value);

  const updateButtonState = () => {
    const min = getNumber(minBet);
    const max = getNumber(maxBet);
    const valid = minBet.value.trim() !== ""
      && maxBet.value.trim() !== ""
      && !isNaN(min) && min >= 0.1
      && !isNaN(max) && max >= 0.1
      && max >= min;
    calculateButton.disabled = !valid;
  };

  const calculate = () => {
    const selectedProfile = form.querySelector('input[name="risk-profile"]:checked');
    const profile = profiles[selectedProfile ? selectedProfile.value : "balanced"];
    const base = getNumber(maxBet) * 10;
    const recommendedBankroll = base * (1 + profile.buffer / 100);

    const locale = document.documentElement.lang === "uk" ? "uk-UA" : "en-US";
    bankrollOutput.textContent = `${recommendedBankroll.toLocaleString(locale, { maximumFractionDigits: 2 })} USDT`;
    bufferOutput.textContent = `${profile.buffer}%`;
  };

  const handleInputChange = () => {
    updateButtonState();
    if (!calculateButton.disabled) {
      calculate();
    }
  };

  minBet.addEventListener("input", handleInputChange);
  maxBet.addEventListener("input", handleInputChange);
  form.querySelectorAll('input[name="risk-profile"]').forEach((input) => {
    input.addEventListener("change", calculate);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    updateButtonState();
    if (!calculateButton.disabled) {
      calculate();
    }
  });

  window.addEventListener("languagechange", () => {
    if (!calculateButton.disabled) {
      calculate();
    }
  });

  updateButtonState();
  calculate();
})();
              <div class="room-card-footer"><span>Bet limits<br><strong>50 — 500 USDT</strong></span><button type="button" data-modal-target="bet-limit-modal">Watch live stream <span aria-hidden="true">↗</span></button></div>
            </article>
            <article class="room-card">
              <header class="room-card-header">
                <span class="badge badge-live live-indicator">Live</span>
                <span class="badge badge-verified room-badge">CV-Verified</span>
              </header>
              <div class="room-card-title">
                <h3>Roulette</h3>
                <p>European</p>
                <p>Dealer Elena</p>
              </div>
              <div class="room-card-stats">
                <div class="bankroll-health health-warning"><span>Bankroll health</span><strong>Warning</strong><i aria-hidden="true"></i></div>
                <div><span>Bankroll</span><strong>2,000 USDT</strong></div>
              </div>
              <div class="room-card-footer"><span>Bet limits<br><strong>10 — 100 USDT</strong></span><button type="button" data-modal-target="bet-limit-modal">Watch live stream <span aria-hidden="true">↗</span></button></div>
            </article>
            <article class="room-card">
              <header class="room-card-header">
                <span class="badge badge-live live-indicator">Live</span>
                <span class="badge badge-verified room-badge">CV-Verified</span>
              </header>
              <div class="room-card-title">
                <h3>Baccarat</h3>
                <p>Squeeze</p>
                <p>Dealer Tom</p>
              </div>
              <div class="room-card-stats">
                <div class="bankroll-health health-low"><span>Bankroll health</span><strong>Low</strong><i aria-hidden="true"></i></div>
                <div><span>Bankroll</span><strong>3,000 USDT</strong></div>
              </div>
              <div class="room-card-footer"><span>Bet limits<br><strong>25 — 250 USDT</strong></span><button type="button" data-modal-target="bet-limit-modal">Watch live stream <span aria-hidden="true">↗</span></button></div>
            </article>
          </div>
        </div>
      </section>

      <section class="calculator" id="calculator" aria-labelledby="calculator-title">
        <div class="container calculator-content">
          <header class="section-header">
            <h2 id="calculator-title">Know your numbers before launch</h2>
            <p>Pick your game and limits. See the minimum deposit, maximum loss, and break-even point instantly.</p>
          </header>
          <form class="calculator-form" id="calculator-form">
            <label class="calculator-field calculator-game" for="game-type">Game type
              <select id="game-type" name="game-type">
                <option value="blackjack">Blackjack</option>
                <option value="roulette">Roulette</option>
                <option value="baccarat">Baccarat</option>
              </select>
            </label>
            <label class="calculator-field" for="min-bet">Min bet (USDT)
              <input id="min-bet" name="min-bet" type="number" min="10" value="10" required>
            </label>
            <label class="calculator-field" for="max-bet">Max bet (USDT)
              <input id="max-bet" name="max-bet" type="number" min="10" value="500" required>
            </label>
            <fieldset class="calculator-risk">
              <legend>Risk profile</legend>
              <label><input type="radio" name="risk-profile" value="conservative"> Conservative</label>
              <label><input type="radio" name="risk-profile" value="balanced" checked> Balanced</label>
              <label><input type="radio" name="risk-profile" value="aggressive"> Aggressive</label>
            </fieldset>
            <button type="submit" id="calculate-button">Calculate</button>
          </form>
          <output class="calculator-result" id="calculator-result" aria-live="polite">
            <span>CALCULATOR RESULT</span>
            <span>Recommended bankroll</span>
            <strong id="recommended-bankroll">5,000 USDT</strong>
            <span>Risk buffer <span id="risk-buffer">25%</span></span>
            <a class="btn btn-primary button-gold" href="#for-dealers" data-modal-target="aml-failed-modal">Create room with this deposit.</a>
          </output>
        </div>
      </section>

      <section class="security" id="security" aria-labelledby="security-title">
        <div class="container">
          <header class="section-header">
            <h2 id="security-title">Trust built into every hand and spin</h2>
            <p>Your bankroll stays in an isolated vault. Viewers can verify every deal independently.</p>
          </header>
          <div class="security-list">
            <article><h3>Isolated MPC vaults</h3><p>Each room gets its own vault. Funds never mix with platform assets or other dealers.</p></article>
            <article><h3>Computer Vision and Provably Fair</h3><p>Cameras watch every shuffle and spin. Viewers can check the hash of any round themselves.</p></article>
            <article><h3>AML screening and fiat gateway</h3><p>Every vault is screened for AML. Players deposit by card or Apple Pay with no crypto knowledge.</p></article>
          </div>
        </div>
      </section>

      <section class="how-it-works" id="how-it-works" aria-labelledby="how-it-works-title">
        <div class="container">
          <header class="section-header">
            <h2 id="how-it-works-title">From calculator to live room</h2>
            <p>Two clear paths: one for dealers, one for players.</p>
          </header>
          <div class="path-list">
            <article id="for-dealers">
              <h3>For dealers</h3>
              <ol><li>Calculate your minimum deposit.</li><li>Fund your isolated vault.</li><li>Apply as dealer.</li><li>Launch your live room.</li></ol>
            </article>
            <article>
              <h3>For players</h3>
              <ol><li>Deposit by card or Apple Pay.</li><li>Choose a CV-Verified room.</li><li>Play and verify any hand.</li></ol>
            </article>
          </div>
        </div>
      </section>

      <section class="cta" aria-label="Get started">
        <a class="btn btn-primary button-gold" href="#calculator">Calculate deposit</a>
      </section>
    </main>

    <footer class="site-footer">
      <div class="container footer-content">
        <div class="footer-brand">
          <a href="index.html" aria-label="DealerDAO home"><img src="assets/Logo/logo-main.svg" alt="DealerDAO"></a>
          <p>Provably fair live gaming with your own bankroll.</p>
        </div>
        <nav class="footer-nav" aria-label="Footer navigation">
          <div>
            <h2>Platform</h2>
            <a href="#hero">Home</a>
            <a href="#for-dealers">For dealers</a>
            <a href="#for-dealers">Dealer application</a>
            <a href="#live-rooms">Live rooms</a>
          </div>
          <div>
            <h2>Company</h2>
            <a href="#security">Security</a>
            <a href="#how-it-works">How it works</a>
            <a href="#how-it-works">FAQ</a>
            <a href="#hero">Contact</a>
          </div>
          <div>
            <h2>Resources</h2>
            <a href="#security">Provably fair</a>
            <a href="#calculator">Deposit calculator</a>
            <a href="#security">AML screening</a>
            <a href="#security">Computer vision</a>
          </div>
        </nav>
        <div class="footer-bottom">
          <small>© 2026 DealerDAO. All rights reserved.</small>
          <small>Privacy policy · Terms of service · Responsible gaming</small>
        </div>
      </div>
    </footer>

    <div class="modal-container" id="payment-declined-modal" role="dialog" aria-modal="true" aria-labelledby="payment-declined-title" hidden>
      <button type="button" class="modal-close" aria-label="Close dialog">×</button>
      <p class="modal-eyebrow"><span aria-hidden="true">△</span> Error</p>
      <h2 id="payment-declined-title">Payment declined</h2>
      <p class="modal-description">Your bank declined the card payment of 100 USD. No money was taken and your balance has not changed.</p>
      <div class="modal-actions"><button class="modal-primary" type="button">Try another card</button><button class="modal-secondary" type="button">Pay with Apple Pay</button></div>
    </div>
    <div class="modal-container" id="bet-limit-modal" role="dialog" aria-modal="true" aria-labelledby="bet-limit-title" hidden>
      <button type="button" class="modal-close" aria-label="Close dialog">×</button>
      <p class="modal-eyebrow"><span aria-hidden="true">△</span> Error</p>
      <h2 id="bet-limit-title">Bet exceeds the room limit</h2>
      <p class="modal-description">This table accepts bets from 50 to 500 USDT. Your bet of 750 USDT is above the maximum. Lower the bet to keep playing.</p>
      <div class="modal-actions"><button class="modal-primary" type="button">Set bet to 500 USDT</button><button class="modal-secondary" type="button">Back to the table</button></div>
    </div>
    <div class="modal-container" id="aml-failed-modal" role="dialog" aria-modal="true" aria-labelledby="aml-failed-title" hidden>
      <button type="button" class="modal-close" aria-label="Close dialog">×</button>
      <p class="modal-eyebrow"><span aria-hidden="true">△</span> Error</p>
      <h2 id="aml-failed-title">AML check failed</h2>
      <p class="modal-description">We could not complete the AML check for this application, so no deposit was created. Contact support or edit your details and submit again.</p>
      <div class="modal-actions"><button class="modal-primary" type="button">Edit application</button><button class="modal-secondary" type="button">Contact support</button></div>
    </div>

    <script src="js/calculator.js" defer></script>
    <script src="js/modal.js" defer></script>
    <script src="js/menu.js" defer></script>
    <script src="js/main.js" defer></script>
  </body>
</html>