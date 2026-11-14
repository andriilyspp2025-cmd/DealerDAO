export type LiveGame = "blackjack" | "roulette" | "baccarat" | "holdem";
export const bets: Record<LiveGame, { value: string; label: string }[]> = {
  blackjack: [{ value: "main", label: "Main Hand (2x / BJ 2.5x)" }],
  roulette: [
    { value: "red", label: "Red (2x)" },
    { value: "black", label: "Black (2x)" },
    { value: "even", label: "Even (2x)" },
    { value: "odd", label: "Odd (2x)" },
    { value: "green_zero", label: "Green Zero (36x)" },
  ],
  baccarat: [
    { value: "player", label: "Player (2x)" },
    { value: "banker", label: "Banker (1.95x)" },
    { value: "tie", label: "Tie (9x)" },
  ],
  holdem: [{ value: "player", label: "Play Hand vs. Dealer (2x)" }],
};
export const gameForRoom = (id: string): LiveGame =>
  id.includes("roulette")
    ? "roulette"
    : id.includes("baccarat")
      ? "baccarat"
      : id.includes("holdem")
        ? "holdem"
        : "blackjack";
export async function sha(text: string) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
const codes = (cards: number[]) =>
  cards.map((c) => "23456789TJQKA"[c % 13] + "CDHS"[Math.floor(c / 13)]);
export function blackjackTotal(cards: number[]) {
  let aces = cards.filter((c) => c % 13 === 12).length;
  let n = cards.reduce(
    (sum, c) => sum + (c % 13 === 12 ? 11 : Math.min((c % 13) + 2, 10)),
    0,
  );
  while (n > 21 && aces-- > 0) n -= 10;
  return n;
}
export const baccaratTotal = (cards: number[]) =>
  cards.reduce(
    (s, c) => s + (c % 13 === 12 ? 1 : c % 13 >= 8 ? 0 : (c % 13) + 2),
    0,
  ) % 10;
export function pokerFive(cards: number[]) {
  const counts = new Map<number, number>();
  for (const c of cards)
    counts.set((c % 13) + 2, (counts.get((c % 13) + 2) || 0) + 1);
  const groups = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  let ranks = groups.map((g) => g[0]);
  const ordered = [...ranks].sort((a, b) => b - a);
  const straight =
    ranks.length === 5
      ? ordered[0] - ordered[4] === 4
        ? ordered[0]
        : ordered.join(",") === "14,5,4,3,2"
          ? 5
          : 0
      : 0;
  const flush = new Set(cards.map((c) => Math.floor(c / 13))).size === 1;
  let category = 0;
  if (flush && straight) {
    category = 8;
    ranks = [straight];
  } else if (groups[0][1] === 4) category = 7;
  else if (groups[0][1] === 3 && groups[1][1] === 2) category = 6;
  else if (flush) category = 5;
  else if (straight) {
    category = 4;
    ranks = [straight];
  } else if (groups[0][1] === 3) category = 3;
  else if (groups[0][1] === 2 && groups[1][1] === 2) category = 2;
  else if (groups[0][1] === 2) category = 1;
  let score = category;
  for (let i = 0; i < 5; i++) score = score * 15 + (ranks[i] || 0);
  return score;
}
export function pokerSeven(cards: number[]) {
  let best = 0;
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 4; j++)
      for (let k = j + 1; k < 5; k++)
        for (let l = k + 1; l < 6; l++)
          for (let m = l + 1; m < 7; m++)
            best = Math.max(
              best,
              pokerFive([cards[i], cards[j], cards[k], cards[l], cards[m]]),
            );
  return best;
}
export function resultFromDeck(
  game: LiveGame,
  choice: string,
  deck: number[],
  sector = 0,
) {
  if (!bets[game].some((b) => b.value === choice))
    throw Error("Invalid bet choice");
  let player = deck.slice(0, 2),
    dealer = deck.slice(2, 4),
    idx = 4,
    mult = 0,
    summary = "";
  let telemetry: Record<string, unknown> = {};
  if (game === "blackjack") {
    let a = blackjackTotal(player),
      b = blackjackTotal(dealer);
    if (a === 21 || b === 21) mult = a === b ? 1 : a === 21 ? 2.5 : 0;
    else {
      while (blackjackTotal(player) < 17) player.push(deck[idx++]);
      while (blackjackTotal(dealer) < 17) dealer.push(deck[idx++]);
      a = blackjackTotal(player);
      b = blackjackTotal(dealer);
      mult = a > 21 ? 0 : b > 21 || a > b ? 2 : a === b ? 1 : 0;
    }
    summary = `Player ${a} / Dealer ${b}`;
    telemetry = {
      player_cards: codes(player),
      dealer_cards: codes(dealer),
      player_total: a,
      dealer_total: b,
    };
  } else if (game === "roulette") {
    const red = [
      1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
    ].includes(sector);
    const color = sector === 0 ? "green" : red ? "red" : "black";
    mult =
      sector === 0 && choice === "green_zero"
        ? 36
        : sector !== 0 &&
            ((choice === "red" && red) ||
              (choice === "black" && !red) ||
              (choice === "even" && sector % 2 === 0) ||
              (choice === "odd" && sector % 2 === 1))
          ? 2
          : 0;
    summary = `Pocket ${sector} ${color}`;
    telemetry = { wheel_sector: sector, pocket_color: color };
  } else if (game === "baccarat") {
    let a = baccaratTotal(player),
      b = baccaratTotal(dealer),
      third = -1;
    if (a < 8 && b < 8) {
      if (a <= 5) {
        third = baccaratTotal([deck[idx]]);
        player.push(deck[idx++]);
      }
      if (
        (third === -1 && b <= 5) ||
        (third !== -1 &&
          (b <= 2 ||
            (b === 3 && third !== 8) ||
            (b === 4 && third >= 2 && third <= 7) ||
            (b === 5 && third >= 4 && third <= 7) ||
            (b === 6 && [6, 7].includes(third))))
      )
        dealer.push(deck[idx]);
    }
    a = baccaratTotal(player);
    b = baccaratTotal(dealer);
    mult =
      a === b
        ? choice === "tie"
          ? 9
          : 1
        : choice === "player" && a > b
          ? 2
          : choice === "banker" && b > a
            ? 1.95
            : 0;
    summary = `Player ${a} / Banker ${b}`;
    telemetry = {
      player_cards: codes(player),
      banker_cards: codes(dealer),
      player_total: a,
      banker_total: b,
    };
  } else {
    const board = deck.slice(4, 9),
      a = pokerSeven([...player, ...board]),
      b = pokerSeven([...dealer, ...board]);
    mult = a > b ? 2 : a === b ? 1 : 0;
    summary =
      a > b
        ? "Player wins showdown"
        : a === b
          ? "Split pot"
          : "Dealer wins showdown";
    telemetry = {
      player_cards: codes(player),
      dealer_cards: codes(dealer),
      board_cards: codes(board),
      player_rank: a,
      dealer_rank: b,
    };
  }
  return {
    payout_multiplier: mult,
    outcome_summary: summary,
    cv_telemetry: { ...telemetry, source: "simulated", confidence: 99.4 },
  };
}
export async function evaluateRound(
  game: LiveGame,
  choice: string,
  seed: string,
  client: string,
  nonce: number,
) {
  const hashes = await Promise.all(
    Array.from({ length: 52 }, (_, c) =>
      sha(`${seed}:${client}:${nonce}:${c}`),
    ),
  );
  const deck = Array.from({ length: 52 }, (_, c) => c).sort((a, b) =>
    hashes[a] < hashes[b] ? -1 : hashes[a] > hashes[b] ? 1 : a - b,
  );
  let sector = 0;
  if (game === "roulette") {
    let i = 0,
      n = 255;
    while (n >= 222)
      n = parseInt(
        (await sha(`${seed}:${client}:${nonce}:wheel:${i++}`)).slice(0, 2),
        16,
      );
    sector = n % 37;
  }
  return resultFromDeck(game, choice, deck, sector);
}
export async function verifyLiveRound(
  game: LiveGame,
  choice: string,
  result: any,
  commitment: string,
) {
  if (
    (await sha(result.server_seed)) !== commitment ||
    result.server_seed_hash !== commitment
  )
    return false;
  const expected = await evaluateRound(
    game,
    choice,
    result.server_seed,
    result.client_seed,
    result.nonce,
  );
  const wagerCents = Math.round(
    Number(result.wager_usdt ?? result.bet_amount) * 100,
  );
  const payoutCents = Math.floor(
    (wagerCents * Math.round(expected.payout_multiplier * 100)) / 100,
  );
  return (
    Number.isSafeInteger(wagerCents) &&
    wagerCents > 0 &&
    Number(result.payout_usdt) === payoutCents / 100 &&
    expected.payout_multiplier === Number(result.payout_multiplier) &&
    expected.outcome_summary === result.outcome_summary &&
    Object.entries(expected.cv_telemetry).every(
      ([k, v]) => JSON.stringify(v) === JSON.stringify(result.cv_telemetry[k]),
    )
  );
}
export function demoTournamentStep(stack: number, rival: number, seed: number) {
  const won = seed % 3 !== 0;
  return {
    won,
    chip_stack: won ? stack + rival : 0,
    rival_stack: won ? 0 : rival + stack,
    status: won ? "active" : "eliminated",
    bounties: won ? 1 : 0,
  };
}
export function rankDemoEntries<
  T extends { id: string; chip_stack: number; points: number },
>(entries: T[], format: "elimination" | "leaderboard_race") {
  const value = (entry: T) =>
    format === "leaderboard_race" ? entry.points : entry.chip_stack;
  return [...entries]
    .sort(
      (a, b) => value(b) - value(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    )
    .map((entry, i) => ({ ...entry, position: i + 1 }));
}
