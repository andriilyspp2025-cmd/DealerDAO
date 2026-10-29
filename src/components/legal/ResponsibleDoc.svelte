<script lang="ts">
  import { LEGAL_DOCS_CONTENT } from '../../constants/legal';
  const c = LEGAL_DOCS_CONTENT.responsible;
</script>

<div class="legal-doc-body">
  <div class="alert-gold border-l-4 border-l-gold space-y-1">
    <strong class="text-gold font-bold text-sm block">{c.section1Title}</strong>
    <p>{c.section1Body}</p>
  </div>

  <div class="space-y-3">
    <h3 class="text-base font-bold text-white">{c.section2Title}</h3>
    <ul class="list-disc pl-5 space-y-1.5 text-xs text-gray-400">
      {#each c.section2Items as item}
        <li>{item}</li>
      {/each}
    </ul>
  </div>

  <div class="space-y-3">
    <h3 class="text-base font-bold text-white">{c.section3Title}</h3>
    <p class="text-xs text-gray-400">{c.section3Body}</p>
  </div>
</div>
