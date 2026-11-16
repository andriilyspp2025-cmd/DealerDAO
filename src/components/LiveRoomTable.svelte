<script lang="ts">
  import { MIN_WAGER_USDT, LIVE_ROOM_CHIPS } from "../lib/limits";
  import { playerText, playerErrorMessage } from "../i18n/player";
  import { onMount, untrack } from "svelte";
  import { get } from "svelte/store";
  import { session, balance } from "../stores/authStore";
  import { modalStore } from "../stores/modalStore";
  import { refreshWalletData } from "../lib/api/auth";
  import { liveRpc, readRooms } from "../lib/api/live";
  import { getSupabase, isSupabaseConfigured } from "../lib/supabase";
  import { bets, gameForRoom, verifyLiveRound } from "../lib/games/liveGames";
  let { roomId }: { roomId: string } = $props();
  let game = $derived(gameForRoom(roomId));
  let choice = $state("");
  $effect(() => {
    const first = bets[game][0].value;
    untrack(() => {
      choice = first;
    });
  });
  let wager = $state(5);
  let clientSeed = $state("dealerdao-live");
  let room = $state<any>(null);
  let commitment = $state("");
  let busy = $state(false);
  let error = $state("");
  let history = $state<any[]>([]);
  let historyRevision = 0;
  let playerId = $derived($session?.id);
  $effect(() => {
    const id = playerId;
    untrack(() => {
      historyRevision++;
      history = [];
      commitment = "";
      error = "";
      if (id) void storedHistory(id);
    });
  });
  let valid = $derived(
    Number.isFinite(wager) &&
      wager >= Number(room?.min_bet_usdt ?? MIN_WAGER_USDT) &&
      wager <= Number(room?.max_bet_usdt ?? 500) &&
      Math.abs(wager * 100 - Math.round(wager * 100)) < 1e-7,
  );
  async function load() {
    try {
      room = (await readRooms()).find((r: any) => r.id === roomId) || null;
      if (!room) error = "Live table setup is not yet available.";
    } catch {
      error = "Live table data is unavailable. Please try later.";
    }
  }
  onMount(() => {
    void load();
    if (!isSupabaseConfigured()) return;
    const channel = getSupabase()
      .channel("table:" + roomId)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "rooms",
          filter: "id=eq." + roomId,
        },
        () => {
          void load();
        },
      )
      .subscribe();
    return () => {
      void getSupabase().removeChannel(channel);
    };
  });
  async function storedHistory(id: string) {
    const revision = historyRevision;
    try {
      const { data, error: readError } = await getSupabase()
        .from("game_rounds")
        .select("*")
        .eq("user_id", id)
        .eq("room_id", roomId)
        .order("created_at", { ascending: false })
        .limit(10);
      if (readError || get(session)?.id !== id || revision !== historyRevision)
        return;
      const rounds = await Promise.all(
        (data || []).map(async (round) => ({
          ...round,
          verified: await verifyLiveRound(
            game,
            round.bet_choice,
            round,
            round.server_seed_hash,
          ),
        })),
      );
      if (get(session)?.id === id && revision === historyRevision)
        history = rounds;
    } catch {
      /* A failed history read must not place another wager. */
    }
  }
  async function deal() {
    if (!$session) {
      modalStore.open("auth");
      return;
    }
    if ($balance < wager) {
      modalStore.open("deposit");
      return;
    }
    if (busy || !valid) return;
    busy = true;
    error = "";
    historyRevision++;
    const id = $session.id;
    const selectedChoice = choice,
      amount = wager,
      client = clientSeed;
    try {
      const observed = await liveRpc("live_room_commitment", {
        p_room_slug: roomId,
      });
      commitment = observed.server_seed_hash;
      if (get(session)?.id !== id) return;
      const result = await liveRpc("play_live_room_round", {
        p_room_slug: roomId,
        p_bet_choice: selectedChoice,
        p_wager_usdt: amount,
        p_client_seed: client,
        p_expected_seed_hash: commitment,
      });
      if (get(session)?.id !== id) return;
      result.verified =
        result.nonce === observed.nonce &&
        result.client_seed === client &&
        (await verifyLiveRound(game, selectedChoice, result, commitment));
      if (get(session)?.id !== id) return;
      history = [result, ...history].slice(0, 10);
      await refreshWalletData(id, true);
      await load();
    } catch (err) {
      if (get(session)?.id !== id) return;
      await storedHistory(id);
      if (get(session)?.id !== id) return;
      error = playerErrorMessage(err);
    } finally {
      busy = false;
    }
  }
</script>

<section
  data-i18n-ignore
  aria-label={$playerText("Live table terminal")}
  class="card-glass border-border-gold p-5 sm:p-8 space-y-5"
>
  <div class="flex flex-wrap justify-between gap-3">
    <h2 class="text-2xl font-bold text-white">
      {$playerText("Live table terminal")}
    </h2>
    <span class="badge-gold">{$playerText(game)}</span>
  </div>
  <div
    class="rounded-xl border border-border bg-black/40 p-5 space-y-3"
    aria-label={$playerText("CV Vision HUD")}
  >
    <p class="text-xs text-gold">
      {$playerText("CV Confidence: 99.4% · Simulated recognition telemetry")}
    </p>
    <p class="text-sm text-white">
      {$playerText(history[0]?.outcome_summary || "Waiting for the next deal")}
    </p>
    <p class="text-xs text-gray-400">
      {$playerText("Dealer bankroll:")}
      {$playerText(
        room
          ? "$" + Number(room.dealer_bankroll_usdt).toFixed(2) + " USDT"
          : "Awaiting table setup",
      )}
    </p>
    {#if history[0]}<div class="space-y-3 text-xs text-gray-300">
        {#each [["Player", history[0].cv_telemetry.player_cards], ["Dealer / Banker", history[0].cv_telemetry.dealer_cards || history[0].cv_telemetry.banker_cards], ["Board", history[0].cv_telemetry.board_cards]] as [label, cards]}
          {#if cards?.length}<div class="flex flex-wrap items-center gap-2">
              <span>{$playerText(label)}</span>{#each cards as card}<span
                  class="rounded-md bg-gray-100 text-black border border-gold px-3 py-2 font-bold"
                  >{$playerText(card)}</span
                >{/each}
            </div>{/if}
        {/each}
        {#if history[0].cv_telemetry.wheel_sector !== undefined}<p
            class="text-xl font-bold text-gold"
          >
            {$playerText("Pocket")}
            {$playerText(history[0].cv_telemetry.wheel_sector)} · {$playerText(
              history[0].cv_telemetry.pocket_color,
            )}
          </p>{/if}
      </div>
      <p class="text-xs text-gold">
        {$playerText(
          history[0].verified
            ? "SHA-256 proof verified"
            : "Proof verification failed — inspect round",
        )}
      </p>{/if}
  </div>
  <p class="text-sm text-gray-300">
    {$playerText("Your balance: $")}{$playerText($balance.toFixed(2))}
    {$playerText("USDT · Limits: $")}{$playerText(
      room?.min_bet_usdt ?? MIN_WAGER_USDT,
    )}–${$playerText(room?.max_bet_usdt ?? 500)}
  </p>
  <fieldset disabled={busy} class="space-y-4">
    <div class="flex flex-wrap gap-2">
      {#each LIVE_ROOM_CHIPS as chip}<button
          type="button"
          class="btn-secondary"
          onclick={() =>
            (wager = Math.min(
              Number(room?.max_bet_usdt ?? 500),
              Math.max(Number(room?.min_bet_usdt ?? MIN_WAGER_USDT), chip),
            ))}>${$playerText(chip < 1 ? chip.toFixed(2) : chip)}</button
        >{/each}
    </div>
    <label for={"wager-" + roomId} class="form-label"
      >{$playerText("Custom wager (USDT)")}</label
    ><input
      id={"wager-" + roomId}
      class="input-base"
      type="number"
      min={room?.min_bet_usdt ?? MIN_WAGER_USDT}
      max={room?.max_bet_usdt ?? 500}
      step="0.01"
      bind:value={wager}
      onchange={() =>
        (wager = Math.min(
          Number(room?.max_bet_usdt ?? 500),
          Math.max(
            Number(room?.min_bet_usdt ?? MIN_WAGER_USDT),
            Number(wager) || MIN_WAGER_USDT,
          ),
        ))}
    />
    <div class="flex flex-wrap gap-2">
      {#each bets[game] as bet}<button
          type="button"
          class="btn-secondary text-xs"
          aria-pressed={choice === bet.value}
          onclick={() => (choice = bet.value)}>{$playerText(bet.label)}</button
        >{/each}
    </div>
    <label for={"seed-" + roomId} class="form-label"
      >{$playerText("Client seed")}</label
    ><input
      id={"seed-" + roomId}
      maxlength="128"
      class="input-base"
      bind:value={clientSeed}
    />
  </fieldset>
  <button
    type="button"
    class="btn-gold w-full"
    onclick={deal}
    disabled={busy || !valid || history[0]?.verified === false}
    >{$playerText(busy ? "Dealing…" : "Place Bet & Deal")}</button
  >
  {#if error}<p role="alert" class="alert-error">{$playerText(error)}</p>{/if}
  <div class="space-y-3">
    <h3 class="font-bold text-white">{$playerText("Round History Feed")}</h3>
    {#if !history.length}<p class="text-xs text-gray-400">
        {$playerText("Your completed rounds will appear here.")}
      </p>{/if}
    {#each history as round}<article
        class="rounded-lg border border-border p-4 space-y-2"
      >
        <p class="text-white text-sm">
          {$playerText(round.outcome_summary)} · {$playerText(
            round.payout_multiplier,
          )}{$playerText("× · Payout $")}{$playerText(
            Number(round.payout_usdt).toFixed(2),
          )}
        </p>
        <details class="text-xs text-gray-400">
          <summary class="text-gold cursor-pointer"
            >{$playerText("SHA-256 round proof")}</summary
          >
          <p class="break-all">{$playerText("Round:")} {round.round_id}</p>
          <p class="break-all">
            {$playerText("Server seed:")}
            {round.server_seed}
          </p>
          <p class="break-all">
            {$playerText("Commitment:")}
            {round.server_seed_hash}
          </p>
          <p>
            {$playerText("Client seed:")}
            {round.client_seed}
            {$playerText("· Nonce:")}
            {$playerText(round.nonce)}
          </p>
        </details>
      </article>{/each}
  </div>
</section>
