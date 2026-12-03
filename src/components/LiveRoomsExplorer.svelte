<script lang="ts">
  import { sitePath } from '../lib/site-path';
  import { LIVE_ROOMS, HEALTH_STATUS_LABELS } from '../constants/liveRooms';
  import type { HealthStatus } from '../constants/liveRooms';
  import { t } from '../stores/langStore';
  import { IconSearch } from './icons/index';
  import IconClose from './icons/IconClose.svelte';

  let search = $state('');
  let activeFilter = $state<'all' | 'blackjack' | 'roulette' | 'baccarat' | 'poker'>('all');

  const filters: Array<{ id: 'all' | 'blackjack' | 'roulette' | 'baccarat' | 'poker'; key: 'filterAll' | 'filterBlackjack' | 'filterRoulette' | 'filterBaccarat' | 'filterPoker' }> = [
    { id: 'all', key: 'filterAll' },
    { id: 'blackjack', key: 'filterBlackjack' },
    { id: 'roulette', key: 'filterRoulette' },
    { id: 'baccarat', key: 'filterBaccarat' },
    { id: 'poker', key: 'filterPoker' }
  ];

  let filteredRooms = $derived(
    LIVE_ROOMS.filter((room) => {
      const matchesFilter = activeFilter === 'all' || room.gameType === activeFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        q === '' ||
        room.title.toLowerCase().includes(q) ||
        room.dealerName.toLowerCase().includes(q) ||
        room.gameLabel.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    })
  );

  const healthFillClass: Record<HealthStatus, string> = {
    healthy: 'health-fill-healthy',
    watch: 'health-fill-watch',
    low: 'health-fill-low'
  };

  const healthTextClass: Record<HealthStatus, string> = {
    healthy: 'text-success',
    watch: 'text-warning',
    low: 'text-error'
  };

  function formatUsdt(value: number): string {
    return value.toLocaleString('en-US');
  }
</script>

<div class="space-y-8">
 <nav aria-label="Game modes" class="flex gap-3"><a href={sitePath('/live-rooms')} class="btn-secondary" aria-current="page">Live Tables</a><a href={sitePath('/tournaments')} class="btn-gold">Tournaments</a></nav>
  <!-- Search + game type filters -->
  <div class="card-glass p-4 sm:p-5 space-y-4">
    <div class="relative">
      <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
        <IconSearch size={16} />
      </span>
      <input
        type="text"
        bind:value={search}
        placeholder={$t('searchPlaceholder')}
        class="input-base pl-10 pr-10"
        aria-label={$t('searchPlaceholder')}
      />
      {#if search}
        <button
          type="button"
          class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
          onclick={() => (search = '')}
          aria-label="Clear search"
        >
          <IconClose size={14} />
        </button>
      {/if}
    </div>

    <div class="flex flex-wrap gap-2">
      {#each filters as f}
        <button
          type="button"
          class={activeFilter === f.id ? 'filter-pill-active' : 'filter-pill-inactive'}
          onclick={() => (activeFilter = f.id)}
        >
          {$t(f.key)}
        </button>
      {/each}
    </div>
  </div>

  {#if filteredRooms.length > 0}
    <!-- 3×2 grid with full room details -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {#each filteredRooms as room (room.id)}
        <div class="card-glass-interactive flex flex-col">
          <div class="flex items-center justify-between">
            <span class="badge-live">🔴 Live</span>
            <span class="badge-verified">✓ {room.cvScore}</span>
          </div>

          <div class="mt-4 aspect-video bg-black/70 rounded-lg flex items-center justify-center text-5xl border border-border select-none">
            {room.icon}
          </div>

          <div class="mt-4">
            <h2 class="text-base sm:text-lg font-bold text-white">{room.title}</h2>
            <span class="text-xs text-gray-400">{room.dealerName} · {room.gameLabel}</span>
          </div>

          <div class="mt-4 space-y-3 flex-1">
            <div>
              <div class="flex justify-between items-center text-xs mb-1.5">
                <span class="text-gray-400 uppercase tracking-wider font-semibold" id={"bankroll-health-" + room.id}>Bankroll health</span>
                <span class={`font-bold ${healthTextClass[room.health.status]}`}>
                  {HEALTH_STATUS_LABELS[room.health.status]}
                </span>
              </div>
              <div class="health-bar-track">
                <div
                  class={healthFillClass[room.health.status]}
                  style={`width: ${room.health.pct}%`}
                  role="progressbar"
                  aria-labelledby={"bankroll-health-" + room.id}
                  aria-valuenow={room.health.pct}
                  aria-valuemin="0"
                  aria-valuemax="100"
                ></div>
              </div>
            </div>

            <div class="flex justify-between items-center text-xs">
              <span class="text-gray-400 uppercase tracking-wider font-semibold">Bankroll</span>
              <span class="font-mono font-bold text-white">{formatUsdt(room.bankrollUsdt)} USDT</span>
            </div>

            <div class="flex justify-between items-center text-xs">
              <span class="text-gray-400 uppercase tracking-wider font-semibold">Bet limits</span>
              <span class="font-mono text-gray-300">{room.minBet} — {room.maxBet} USDT</span>
            </div>
          </div>

          <a href={sitePath(`/room/${room.id}`)} class="btn-gold w-full mt-5">
            Watch live stream ↗
          </a>
        </div>
      {/each}
    </div>
  {:else}
    <div class="card-glass py-16 text-center space-y-2">
      <div class="text-4xl">🔍</div>
      <h2 class="text-lg font-bold text-white">{$t('emptyTitle')}</h2>
      <p class="text-sm text-gray-400">{$t('emptySubtitle')}</p>
    </div>
  {/if}
</div>
