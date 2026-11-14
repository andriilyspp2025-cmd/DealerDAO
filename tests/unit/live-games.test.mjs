import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blackjackTotal,
  baccaratTotal,
  resultFromDeck,
  pokerFive,
  pokerSeven,
  evaluateRound,
  sha,
  verifyLiveRound,
  demoTournamentStep,
  rankDemoEntries,
} from "../../src/lib/games/liveGames.ts";
const deck = (first) => [
  ...first,
  ...Array.from({ length: 52 }, (_, i) => i).filter((i) => !first.includes(i)),
];
test("blackjack natural, push and soft aces use exact multipliers", () => {
  assert.equal(blackjackTotal([12, 25, 8]), 12);
  assert.equal(
    resultFromDeck("blackjack", "main", deck([12, 11, 8, 7])).payout_multiplier,
    2.5,
  );
  assert.equal(
    resultFromDeck("blackjack", "main", deck([12, 11, 25, 24]))
      .payout_multiplier,
    1,
  );
});
test("European zero is neither even nor red and pays 36x only on green", () => {
  for (const c of ["red", "black", "even", "odd"])
    assert.equal(
      resultFromDeck("roulette", c, deck([]), 0).payout_multiplier,
      0,
    );
  assert.equal(
    resultFromDeck("roulette", "green_zero", deck([]), 0).payout_multiplier,
    36,
  );
});
test("baccarat natural banker win and main-hand tie push", () => {
  assert.equal(baccaratTotal([12, 8]), 1);
  assert.equal(
    resultFromDeck("baccarat", "banker", deck([2, 15, 3, 28]))
      .payout_multiplier,
    1.95,
  );
  assert.equal(
    resultFromDeck("baccarat", "tie", deck([2, 15, 28, 41])).payout_multiplier,
    9,
  );
  assert.equal(
    resultFromDeck("baccarat", "player", deck([2, 15, 28, 41]))
      .payout_multiplier,
    1,
  );
});
test("holdem best-of-seven ranks straight flush above quads and wheel correctly", () => {
  assert.ok(
    pokerSeven([8, 9, 10, 11, 12, 13, 14]) >
      pokerSeven([0, 13, 26, 39, 1, 2, 3]),
  );
  assert.ok(pokerFive([12, 13, 27, 41, 3]) < pokerFive([0, 14, 28, 42, 4]));
});
test("deterministic replay validates SHA commitments and rejects edited multipliers", async () => {
  for (const [game, choice] of [
    ["blackjack", "main"],
    ["roulette", "red"],
    ["baccarat", "banker"],
    ["holdem", "player"],
  ]) {
    const r = await evaluateRound(game, choice, "server-vector", "client", 2);
    const commit = await sha("server-vector");
    const round = {
      ...r,
      server_seed: "server-vector",
      client_seed: "client",
      nonce: 2,
      server_seed_hash: commit,
      wager_usdt: 10,
      payout_usdt:
        Math.floor((1000 * Math.round(r.payout_multiplier * 100)) / 100) / 100,
    };
    assert.equal(round.cv_telemetry.confidence, 99.4);
    assert.equal(round.cv_telemetry.source, "simulated");
    assert.ok(await verifyLiveRound(game, choice, round, commit));
    assert.ok(
      !(await verifyLiveRound(
        game,
        choice,
        { ...round, payout_multiplier: 999 },
        commit,
      )),
    );
  }
});
test("demo knockout conserves stacks and zero stack eliminates", () => {
  assert.deepEqual(demoTournamentStep(100, 50, 0), {
    won: false,
    chip_stack: 0,
    rival_stack: 150,
    status: "eliminated",
    bounties: 0,
  });
  assert.equal(demoTournamentStep(100, 50, 1).chip_stack, 150);
});

test("static EN/UK dictionary has no duplicate translation keys", async () => {
  const ts = await import("typescript");
  const { readFileSync } = await import("node:fs");
  const file = ts.createSourceFile(
    "static.ts",
    readFileSync(new URL("../../src/i18n/static.ts", import.meta.url), "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  let checked = false;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === "EN_UK") {
      const seen = new Set();
      for (const property of node.initializer.properties) {
        const key = property.name.text;
        assert.ok(!seen.has(key), "Duplicate i18n key: " + key);
        seen.add(key);
      }
      checked = true;
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  assert.ok(checked);
});

test("leaderboard ranking uses points or stacks with stable ID tie breaks", () => {
  const entries = [
    { id: "b", points: 10, chip_stack: 500 },
    { id: "a", points: 10, chip_stack: 100 },
    { id: "c", points: 20, chip_stack: 0 },
  ];
  assert.deepEqual(
    rankDemoEntries(entries, "leaderboard_race").map((e) => [e.id, e.position]),
    [
      ["c", 1],
      ["a", 2],
      ["b", 3],
    ],
  );
  assert.deepEqual(
    rankDemoEntries(entries, "elimination").map((e) => e.id),
    ["b", "a", "c"],
  );
  assert.deepEqual(
    entries.map((e) => e.id),
    ["b", "a", "c"],
  );
});
