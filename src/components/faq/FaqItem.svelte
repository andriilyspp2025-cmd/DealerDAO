<script lang="ts">
  let {
    q,
    a,
    isOpen,
    onToggle
  }: {
    q: string;
    a: string;
    isOpen: boolean;
    onToggle: () => void;
  } = $props();
</script>

<div class="card-glass p-0 overflow-hidden border-border transition-all">
  <button 
    type="button" 
    class="faq-trigger-btn"
    onclick={onToggle}
  >
    <span>{q}</span>
    <span class="text-gold text-base ml-3 transform transition-transform duration-200 {isOpen ? 'rotate-180' : ''}">
      ▼
    </span>
  </button>
  {#if isOpen}
    <div class="faq-answer-body">
      {a}
    </div>
  {/if}
</div>
