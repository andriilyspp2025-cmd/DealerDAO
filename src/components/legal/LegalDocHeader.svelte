<script lang="ts">
  import { LEGAL_HEADER_TEXT, LEGAL_TABS_CONFIG, type LegalTabId } from '../../constants/legal';
  import IconDownload from '../icons/IconDownload.svelte';

  let { activeTab }: { activeTab: LegalTabId } = $props();

  let activeConfig = $derived(LEGAL_TABS_CONFIG.find(t => t.id === activeTab) || LEGAL_TABS_CONFIG[0]);
</script>

<div class="doc-header-bar">
  <span>{LEGAL_HEADER_TEXT.lastUpdatedLabel} <strong class="text-white">{LEGAL_HEADER_TEXT.lastUpdatedDate}</strong></span>
  <a 
    href={`/docs/${activeConfig.fileName}.md`}
    download 
    class="btn-download-md"
  >
    <IconDownload />
    <span>{LEGAL_HEADER_TEXT.downloadButton}</span>
  </a>
</div>
