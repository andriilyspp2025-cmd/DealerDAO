<script lang="ts">
  import { FAQ_PAGE_TEXT } from '../constants/faq';
  import { translateToUa } from '../i18n/static';
  import { currentLang } from '../stores/langStore';
  import IconSearch from './icons/IconSearch.svelte';
  import FaqCategoryFilter, { type FaqCategory } from './faq/FaqCategoryFilter.svelte';
  import FaqItem from './faq/FaqItem.svelte';

  let activeCategory = $state<FaqCategory>('all');
  let searchQuery = $state('');
  let openItems = $state<Record<string, boolean>>({ q1: true });

  function toggleItem(id: string) {
    openItems[id] = !openItems[id];
  }

  const localize = $derived($currentLang === 'uk' ? translateToUa : (text: string) => text);
  const query = $derived(searchQuery.trim().toLocaleLowerCase($currentLang));
  const filteredItems = $derived(FAQ_PAGE_TEXT.items
    .filter(item => activeCategory === 'all' || item.category === activeCategory)
    .map(item => ({ ...item, q: localize(item.q), a: localize(item.a) }))
    .filter(item => item.q.toLocaleLowerCase($currentLang).includes(query) ||
      item.a.toLocaleLowerCase($currentLang).includes(query)));
</script>

<div data-i18n-ignore class="space-y-6 max-w-3xl mx-auto">
  <div class="relative">
    <span class="absolute left-3.5 top-3.5 text-gray-400">
      <IconSearch />
    </span>
    <input 
      type="search" 
      bind:value={searchQuery}
      placeholder={localize(FAQ_PAGE_TEXT.searchPlaceholder)}
      class="input-base pl-10 py-3"
    />
  </div>

  <FaqCategoryFilter bind:activeCategory {localize} />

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
        {localize(FAQ_PAGE_TEXT.noResultsText)}
      </div>
    {/if}
  </div>
</div>
