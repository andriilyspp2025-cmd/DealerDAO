export const stakeLimits = {
  minBet: { min: 1, max: 100, step: 1 },
  maxBet: { min: 10, max: 2000, step: 10 },
};

const gameMultipliers = {
  blackjack: { base: 60, bufferPct: 0.25 },
  roulette: { base: 80, bufferPct: 0.35 },
  baccarat: { base: 70, bufferPct: 0.30 },
  poker: { base: 90, bufferPct: 0.40 },
};

const riskFactors = { conservative: 1.5, balanced: 1, aggressive: 0.7 };

/** @typedef {keyof typeof riskFactors} RiskProfile */
/** @typedef {'required' | 'range' | 'step' | 'order'} StakeError */

/**
 * @param {number | null | undefined} value
 * @param {{ min: number, max: number, step: number }} limits
 * @returns {StakeError | null}
 */
function validateStake(value, { min, max, step }) {
  if (value == null) return 'required';
  if (!Number.isFinite(value) || value < min || value > max) return 'range';
  if ((value - min) % step !== 0) return 'step';
  return null;
}

/**
 * @param {string} game
 * @param {number | null | undefined} minBet
 * @param {number | null | undefined} maxBet
 * @param {RiskProfile} riskProfile
 */
export function calculateBankroll(game, minBet, maxBet, riskProfile) {
  const errors = {
    minBet: validateStake(minBet, stakeLimits.minBet),
    maxBet: validateStake(maxBet, stakeLimits.maxBet),
  };

  if (minBet == null || maxBet == null || errors.minBet || errors.maxBet) {
    return { errors, result: null };
  }
  if (minBet > maxBet) {
    errors.maxBet = 'order';
    return { errors, result: null };
  }
  if (!Object.hasOwn(gameMultipliers, game) || !Object.hasOwn(riskFactors, riskProfile)) {
    return { errors, result: null };
  }

  const { base, bufferPct } = gameMultipliers[/** @type {keyof typeof gameMultipliers} */ (game)];
  const recommendedBankroll = Math.round(maxBet * base * riskFactors[riskProfile]);
  const riskBuffer = Math.round(recommendedBankroll * bufferPct);
  const maxDrawdown = Math.round(maxBet * 25 * (riskProfile === 'aggressive' ? 1.4 : 1));
  const breakEvenRounds = Math.round(recommendedBankroll / (maxBet * 0.02));

  return { errors, result: { recommendedBankroll, riskBuffer, maxDrawdown, breakEvenRounds } };
}
