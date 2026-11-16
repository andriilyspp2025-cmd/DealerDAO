/** Canonical player-facing limits; SQL migrations enforce the same thresholds. */
export const MIN_WAGER_USDT = 0.01;
export const MIN_WITHDRAWAL_USDT = 0.05;
export const COIN_FLIP_CHIPS = [0.01, 0.05, 0.1, 1, 5, 25] as const;
export const LIVE_ROOM_CHIPS = [0.01, 0.1, 1, 5, 25, 100] as const;
