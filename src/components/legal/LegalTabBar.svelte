<script lang="ts">
  import { LEGAL_TABS_CONFIG, type LegalTabId } from '../../constants/legal';

  export type TabId = LegalTabId;

  let { 
    activeTab = $bindable('terms'),
    onSelect
  }: { 
    activeTab: TabId;
    onSelect: (id: TabId) => void;
  } = $props();

  const tabs = LEGAL_TABS_CONFIG;
</script>

<div class="flex gap-2 overflow-x-auto pb-2 border-b border-border scrollbar-none">
  {#each tabs as tab}
    <button 
      type="button" 
      class={activeTab === tab.id ? 'pill-nav-active' : 'pill-nav-inactive'}
      onclick={() => onSelect(tab.id as TabId)}
    >
      <span>{tab.icon}</span>
      <span>{tab.label}</span>
    </button>
  {/each}
</div>
