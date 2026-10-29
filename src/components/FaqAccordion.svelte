<script lang="ts">
  import { FAQ_PAGE_TEXT } from '../constants/faq';
  import IconSearch from './icons/IconSearch.svelte';
  import FaqCategoryFilter, { type FaqCategory } from './faq/FaqCategoryFilter.svelte';
  import FaqItem from './faq/FaqItem.svelte';

  let activeCategory = $state<FaqCategory>('all');
  let searchQuery = $state('');
  let openItems = $state<Record<string, boolean>>({ q1: true });

  function toggleItem(id: string) {
    openItems[id] = !openItems[id];
  }

  let filteredItems = $derived(
    FAQ_PAGE_TEXT.items.filter(item => {
      const matchCategory = activeCategory === 'all' || item.category === activeCategory;
      const matchSearch = searchQuery.trim() === '' || 
        item.q.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.a.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    })
  );
</script>

<div class="space-y-6 max-w-3xl mx-auto">
  <div class="relative">
    <span class="absolute left-3.5 top-3.5 text-gray-400">
      <IconSearch />
    </span>
    <input 
      type="search" 
      bind:value={searchQuery}
      placeholder={FAQ_PAGE_TEXT.searchPlaceholder}
      class="input-base pl-10 py-3"
    />
  </div>

  <FaqCategoryFilter bind:activeCategory />

  <div class="space-y-3">
    {#each filteredItems as item (item.id)}
      <FaqItem 
        q={item.q} 
        a={item.a} 
        isOpen={Boolean(openItems[item.id])} 
        onToggle={() => toggleItem(item.id)} 
      />
    {/each}

    {#if filteredItems.length === 0}
      <div class="text-center py-12 card-glass text-gray-400">
        {FAQ_PAGE_TEXT.noResultsText}
      </div>
    {/if}
  </div>
</div>
