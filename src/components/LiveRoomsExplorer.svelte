<script lang="ts">
  import EditorialIcon from './icons/EditorialIcon.svelte';
  import { sitePath } from '../lib/site-path';
  import { LIVE_ROOMS } from '../constants/liveRooms';
  import LiveRoomCard from './ui/LiveRoomCard.svelte';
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
        <LiveRoomCard {room} headingLevel={2} />
      {/each}
    </div>
  {:else}
    <div class="card-glass py-16 text-center space-y-2">
      <div><EditorialIcon name="search" size={44} /></div>
      <h2 class="text-lg font-bold text-white">{$t('emptyTitle')}</h2>
      <p class="text-sm text-gray-400">{$t('emptySubtitle')}</p>
    </div>
  {/if}
</div>
