<script lang="ts">
  import { FAQ_PAGE_TEXT } from '../../constants/faq';

  export type FaqCategory = 'all' | 'players' | 'dealers' | 'security' | 'payments';

  let {
    activeCategory = $bindable<FaqCategory>('all'),
    localize
  }: {
    activeCategory: FaqCategory;
    localize: (text: string) => string;
  } = $props();

  const categories = FAQ_PAGE_TEXT.categories;
</script>

<div class="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
  {#each categories as cat}
    <button 
      type="button" 
      class={activeCategory === cat.id ? 'filter-pill-active' : 'filter-pill-inactive'}
      onclick={() => activeCategory = cat.id}
    >
      {localize(cat.label)}
    </button>
  {/each}
</div>
