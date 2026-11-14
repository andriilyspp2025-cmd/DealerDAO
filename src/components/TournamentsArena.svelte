<script lang="ts">
  import { playerText, playerErrorMessage } from "../i18n/player";
  import { onMount, untrack } from "svelte";
  import { session } from "../stores/authStore";
  import { get } from "svelte/store";
  import { modalStore } from "../stores/modalStore";
  import { refreshWalletData } from "../lib/api/auth";
  import { readTournaments, liveRpc } from "../lib/api/live";
  import { getSupabase, isSupabaseConfigured } from "../lib/supabase";
  import {
    demoTournamentStep,
    rankDemoEntries,
    sha,
  } from "../lib/games/liveGames";
  const stream =
    "https://www.youtube.com/embed/jvHrUnuLFuk?si=Kciso9CBRpCybBM9&start=840";
  const demoRows = () =>
    ["RiverFox", "NovaAce", "ChipPilot", "QuietKing", "LastOrbit"].map(
      (name, i) => ({
        id: "demo-" + i,
        nickname: name,
        chip_stack: [420000, 310000, 250000, 120000, 45000][i],
        points: 920 - i * 150,
        bounties_won: Math.max(0, 3 - i),
        status: "active",
        position: i + 1,
      }),
    );
  let format = $state<"elimination" | "leaderboard_race">("elimination");
  let tournaments = $state<any[]>([]);
  let offline = $state(false);
  let demoEntries = $state<any[]>(demoRows());
  let joinedDemo = $state(false);
  let stage = $state(1);
  let busy = $state(false);
  let message = $state("");
  let error = $state("");
  let proof = $state<any>(null);
  let viewer = $derived($session?.id);
  $effect(() => {
    void viewer;
    untrack(() => {
      proof = null;
      message = "";
      error = "";
    });
  });
  let selected = $derived(tournaments.find((t) => t.format === format));
  let demo = $derived(offline || !$session || !selected || selected.is_demo);
  let rows = $derived(
    demo
      ? demoEntries
      : [...(selected?.tournament_entries || [])].sort(
          (a: any, b: any) => (a.position || 999) - (b.position || 999),
        ),
  );
  async function load() {
    try {
      tournaments = await readTournaments();
      offline = !tournaments.length;
    } catch {
      offline = true;
    }
  }
  onMount(() => {
    void load();
    if (!isSupabaseConfigured()) return;
    const channel = getSupabase()
      .channel("tournament-arena")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournament_entries" },
        () => {
          void load();
        },
      )
      .subscribe();
    return () => {
      void getSupabase().removeChannel(channel);
    };
  });
  function change(next: typeof format) {
    if (busy) return;
    format = next;
    demoEntries = demoRows();
    joinedDemo = false;
    stage = 1;
    proof = null;
    error = "";
    message = "";
  }
  async function join() {
    if (busy) return;
    if (demo) {
      joinedDemo = true;
      demoEntries = [
        ...demoRows(),
        {
          id: "you",
          nickname: "You (Demo)",
          chip_stack: 250000,
          points: 0,
          bounties_won: 0,
          status: "active",
          position: 6,
        },
      ];
      message = "Registered in local demo — no USDT charged.";
      return;
    }
    if (!$session) {
      modalStore.open("auth");
      return;
    }
    busy = true;
    error = "";
    const id = $session.id;
    try {
      await liveRpc("join_tournament", { p_tournament_slug: selected.slug });
      await refreshWalletData(id, true);
      if (get(session)?.id !== id) return;
      await load();
      message = "Registration confirmed.";
    } catch (err) {
      if (get(session)?.id !== id) return;
      error = playerErrorMessage(err);
    } finally {
      busy = false;
    }
  }
  async function play(strategy = "standard") {
    if (busy) return;
    if (demo) {
      const you = demoEntries.find((e) => e.id === "you");
      if (!you) {
        message = "Register in the demo first.";
        return;
      }
      if (you.status !== "active") {
        message = "Demo stack eliminated. Register to restart.";
        return;
      }
      if (format === "leaderboard_race") {
        demoEntries = rankDemoEntries(
          demoEntries.map((e) =>
            e.id === "you" ? { ...e, points: e.points + 500 } : e,
          ),
          "leaderboard_race",
        );
        message =
          "Demo race points added. Funded race points come only from settled live-room wins.";
        return;
      }
      const rival = demoEntries.find(
        (e) => e.id !== "you" && e.status === "active",
      );
      if (!rival) {
        message = "Demo champion! Virtual showcase payout only.";
        return;
      }
      const step = demoTournamentStep(
        you.chip_stack,
        rival.chip_stack,
        stage++,
      );
      demoEntries = rankDemoEntries(
        demoEntries.map((e) =>
          e.id === "you"
            ? {
                ...e,
                chip_stack: step.chip_stack,
                bounties_won: e.bounties_won + step.bounties,
                status: step.status,
              }
            : e.id === rival.id
              ? {
                  ...e,
                  chip_stack: step.rival_stack,
                  status: step.won ? "eliminated" : "active",
                }
              : e,
        ),
        "elimination",
      );
      message = step.won
        ? "Demo knockout won"
        : "Demo elimination — no real funds lost";
      return;
    }
    busy = true;
    error = "";
    const id = $session?.id;
    try {
      const observed = await liveRpc("tournament_commitment", {
        p_tournament_slug: selected.slug,
      });
      if (get(session)?.id !== id) return;
      const result = await liveRpc("play_tournament_hand", {
        p_tournament_slug: selected.slug,
        p_strategy: strategy,
        p_expected_seed_hash: observed.server_seed_hash,
      });
      if (get(session)?.id !== id) return;
      const verified =
        result.server_seed &&
        (await sha(result.server_seed)) === observed.server_seed_hash &&
        result.nonce === observed.nonce;
      if (get(session)?.id !== id) return;
      proof = { ...result, verified };
      message =
        result.summary +
        (Number(result.prize) > 0
          ? ` · Prize $${Number(result.prize).toFixed(2)} USDT`
          : "");
      await refreshWalletData(id, true);
      await load();
    } catch (err) {
      if (get(session)?.id !== id) return;
      error = playerErrorMessage(err);
    } finally {
      busy = false;
    }
  }
</script>

<section
  data-i18n-ignore
  class="space-y-8"
  aria-label={$playerText("Tournament arena")}
>
  <div
    class="aspect-video rounded-xl overflow-hidden border border-gold/30 bg-black"
  >
    <iframe
      class="w-full h-full"
      src={stream}
      title={$playerText("YouTube video player")}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
  </div>
  <a
    class="text-xs text-gold underline"
    href="https://www.youtube.com/watch?v=jvHrUnuLFuk&t=840s"
    target="_blank"
    rel="noopener noreferrer">{$playerText("Open broadcast on YouTube")}</a
  >
  <div class="flex flex-wrap gap-3">
    <button
      type="button"
      class="btn-secondary"
      disabled={busy}
      aria-pressed={format === "elimination"}
      onclick={() => change("elimination")}
      >{$playerText("Knockout / Elimination Bracket")}</button
    ><button
      type="button"
      class="btn-secondary"
      disabled={busy}
      aria-pressed={format === "leaderboard_race"}
      onclick={() => change("leaderboard_race")}
      >{$playerText("Live Rooms Leaderboard Race")}</button
    >
  </div>
  <div class="card-glass p-5 space-y-4">
    <h2 class="text-2xl font-bold text-white">
      {$playerText(
        selected?.title ||
          (format === "elimination"
            ? "$8K NLH Main Event Showcase / High-Roller Knockout Arena"
            : "Live Rooms Multiplier Race"),
      )}
    </h2>
    <p class="text-sm text-gray-400">
      {$playerText(
        demo
          ? "Local demo standings · virtual chips and prizes · no wallet debit or credit"
          : "Funded tournament · buy-in $" +
              Number(selected.buy_in_usdt).toFixed(2) +
              " USDT",
      )}
      {$playerText("· Starting stack: 250,000")}
    </p>
    <h3 class="text-gold font-bold">
      {$playerText("Position Payout Structure")}
    </h3>
    <p class="text-sm text-gray-300">
      {$playerText("1st: 45% · 2nd: 27% · 3rd: 18% · 4th–5th: 5% each")}
    </p>
    <p class="text-xs text-gray-400">
      {$playerText(
        "Knockout bounties track eliminations; separate cash bounties are not funded in this event.",
      )}
    </p>
    <div class="flex flex-wrap gap-3">
      <button type="button" class="btn-gold" disabled={busy} onclick={join}
        >{$playerText("Register / Buy-In")}</button
      ><button
        type="button"
        class="btn-secondary"
        disabled={busy}
        onclick={() => play()}>{$playerText("Play Tournament Hand")}</button
      >{#if !demo}<button
          type="button"
          class="btn-secondary"
          disabled={busy}
          onclick={() => play("finish")}
          >{$playerText("Finish / Claim Prize")}</button
        >{/if}
    </div>
  </div>
  <div class="overflow-x-auto rounded-xl border border-border">
    <table class="w-full text-xs text-left">
      <caption class="text-white font-bold text-base text-left p-4"
        >{$playerText("Live Elimination Leaderboard")}</caption
      ><thead class="text-gold bg-white/5"
        ><tr
          >{#each ["Rank #", "Player", "Chip Stack / Points", "Bounties", "Status", "Projected Payout"] as label}<th
              class="p-3 whitespace-nowrap">{$playerText(label)}</th
            >{/each}</tr
        ></thead
      ><tbody>
        {#each rows as entry, i}<tr class="border-t border-border text-gray-300"
            ><td class="p-3">#{$playerText(entry.position || i + 1)}</td><td
              class="p-3 whitespace-nowrap"
              >{entry.id === "you"
                ? $playerText("You (Demo)")
                : entry.nickname}</td
            ><td class="p-3"
              >{$playerText(
                Number(
                  format === "elimination" ? entry.chip_stack : entry.points,
                ).toLocaleString("en-US"),
              )}</td
            ><td class="p-3">{$playerText(entry.bounties_won)}</td><td
              class="p-3 whitespace-nowrap"
              >{$playerText(
                entry.status === "eliminated"
                  ? "ELIMINATED"
                  : entry.status === "cashed"
                    ? "CASHED"
                    : i === 0
                      ? "CHIP LEADER"
                      : entry.chip_stack < 100000
                        ? "AT RISK"
                        : "IN PLAY",
              )}</td
            ><td class="p-3"
              >${$playerText(
                (
                  Number(
                    selected?.prize_pool_usdt ??
                      (format === "elimination" ? 8000 : 1000),
                  ) *
                  ([0.45, 0.27, 0.18, 0.05, 0.05][
                    (entry.position || i + 1) - 1
                  ] || 0)
                ).toFixed(2),
              )}
              {$playerText(demo ? "virtual" : "USDT")}</td
            ></tr
          >{/each}
      </tbody>
    </table>
  </div>
  {#if message}<p role="status" class="text-sm text-green-400">
      {$playerText(message)}
    </p>{/if}{#if error}<p role="alert" class="alert-error">
      {$playerText(error)}
    </p>{/if}
  {#if proof?.server_seed}<details class="text-xs text-gray-400">
      <summary class="text-gold"
        >{$playerText("Tournament SHA-256 proof ·")}
        {$playerText(
          proof.verified ? "Commitment verified" : "Verification failed",
        )}</summary
      >
      <p class="break-all">{$playerText("Server seed:")} {proof.server_seed}</p>
      <p class="break-all">
        {$playerText("Commitment:")}
        {proof.server_seed_hash}
      </p>
      <p>
        {$playerText("Strategy:")}
        {proof.client_seed}
        {$playerText("· Nonce:")}
        {$playerText(proof.nonce)}
      </p>
    </details>{/if}
</section>
