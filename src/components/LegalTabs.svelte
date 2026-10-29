<script lang="ts">
  import { onMount } from 'svelte';
  import LegalTabBar, { type TabId } from './legal/LegalTabBar.svelte';
  import LegalDocHeader from './legal/LegalDocHeader.svelte';
  import TermsDoc from './legal/TermsDoc.svelte';
  import PrivacyDoc from './legal/PrivacyDoc.svelte';
  import AmlDoc from './legal/AmlDoc.svelte';
  import ResponsibleDoc from './legal/ResponsibleDoc.svelte';
  import DealerDoc from './legal/DealerDoc.svelte';
  import CookieDoc from './legal/CookieDoc.svelte';

  let activeTab = $state<TabId>('terms');

  function setTab(id: TabId) {
    activeTab = id;
    if (typeof window !== 'undefined') {
      history.replaceState(null, '', `#${id}`);
    }
  }

  onMount(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '') as TabId;
      const validTabs: TabId[] = ['terms', 'privacy', 'aml', 'responsible', 'dealer', 'cookies'];
      if (validTabs.includes(hash)) {
        activeTab = hash;
      }
    }
  });
</script>

<div class="space-y-6 max-w-4xl mx-auto">
  <LegalTabBar bind:activeTab onSelect={setTab} />

  <div class="card-glass border-border-gold p-6 sm:p-10 space-y-6">
    <LegalDocHeader {activeTab} />

    {#if activeTab === 'terms'}
      <TermsDoc />
    {:else if activeTab === 'privacy'}
      <PrivacyDoc />
    {:else if activeTab === 'aml'}
      <AmlDoc />
    {:else if activeTab === 'responsible'}
      <ResponsibleDoc />
    {:else if activeTab === 'dealer'}
      <DealerDoc />
    {:else if activeTab === 'cookies'}
      <CookieDoc />
    {/if}
  </div>
</div>
