<script lang="ts">
  import IconClose from '../icons/IconClose.svelte';
  let { onClose }: { onClose: () => void } = $props();
</script>

<button 
  type="button" 
  class="modal-close-btn"
  onclick={onClose}
  aria-label="Close window"
>
  <IconClose />
</button>
