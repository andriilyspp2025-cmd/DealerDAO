<script lang="ts">
  import { playerText } from "../../i18n/player";
  import IconClose from '../icons/IconClose.svelte';
  let { onClose }: { onClose: () => void } = $props();
</script>

<button 
  type="button" 
  class="modal-close-btn"
  onclick={onClose}
  aria-label={$playerText("Close window")}
>
  <IconClose />
</button>
