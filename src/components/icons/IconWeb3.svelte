<script lang="ts">
  let { size = 16, class: className = "" }: { size?: number; class?: string } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" class={className}>
  <path d="M21.7 8.1l-2.4-7.2c-.1-.3-.4-.5-.8-.5-.3 0-.6.2-.7.5L15.4 8H8.6L6.2.9c-.1-.3-.4-.5-.7-.5-.4 0-.7.2-.8.5L2.3 8.1c-.2.5 0 1.1.4 1.4L12 17.2l9.3-7.7c.4-.3.6-.9.4-1.4z"/>
</svg>
