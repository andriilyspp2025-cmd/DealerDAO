(() => {
  const hoursSlider = document.getElementById("dealer-hours-slider");
  const betSlider = document.getElementById("dealer-bet-slider");
  const playersSlider = document.getElementById("dealer-players-slider");

  const hoursVal = document.getElementById("dealer-hours-val");
  const betVal = document.getElementById("dealer-bet-val");
  const playersVal = document.getElementById("dealer-players-val");

  const monthlyOut = document.getElementById("dealer-calc-monthly");
  const dailyOut = document.getElementById("dealer-calc-daily");

  if (!hoursSlider || !betSlider || !playersSlider || !monthlyOut || !dailyOut) {
    return;
  }

  const updateCalculations = () => {
    const hours = parseInt(hoursSlider.value, 10) || 4;
    const bet = parseInt(betSlider.value, 10) || 50;
    const players = parseInt(playersSlider.value, 10) || 4;

    if (hoursVal) hoursVal.textContent = hours.toString();
    if (betVal) betVal.textContent = `${bet} USDT`;
    if (playersVal) playersVal.textContent = players.toString();

    // Розрахунок: 40 роздач на годину, 2.5% середній рейк/комісія, 90% частка дилера
    const roundsPerHour = 40;
    const hourlyVolume = roundsPerHour * players * bet;
    const dealerHourlyEarn = hourlyVolume * 0.025 * 0.90;
    const dealerDailyEarn = Math.round(dealerHourlyEarn * hours);
    const dealerMonthlyEarn = Math.round(dealerDailyEarn * 24);

    monthlyOut.textContent = `${dealerMonthlyEarn.toLocaleString("en-US")} USDT`;
    dailyOut.textContent = `~${dealerDailyEarn.toLocaleString("en-US")} USDT / день`;
  };

  [hoursSlider, betSlider, playersSlider].forEach((slider) => {
    slider.addEventListener("input", updateCalculations);
  });

  updateCalculations();
})();
