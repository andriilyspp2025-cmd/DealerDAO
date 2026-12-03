<script lang="ts" module>
  export interface SelectOption {
    value: string;
    label: string;
    hint?: string;
    disabled?: boolean;
  }
</script>

<script lang="ts">
  let {
    options = [],
    value = $bindable(''),
    placeholder = '',
    searchable = false,
    searchPlaceholder = '',
    id = 'select-' + Math.random().toString(36).slice(2, 9),
    required = false,
    disabled = false,
    label = '',
    includeSelectionInLabel = false
  }: {
    options: SelectOption[];
    value: string;
    placeholder?: string;
    searchable?: boolean;
    searchPlaceholder?: string;
    id?: string;
    required?: boolean;
    disabled?: boolean;
    label?: string;
    includeSelectionInLabel?: boolean;
  } = $props();

  let open = $state(false);
  let query = $state('');
  let highlightedIndex = $state(-1);
  let openUp = $state(false);
  let containerEl: HTMLElement;

  let filtered = $derived(
    searchable && query.trim()
      ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()))
      : options
  );

  let selectedLabel = $derived(
    options.find((o) => o.value === value)?.label ?? placeholder ?? ''
  );

  function toggle() {
    if (open) {
      close();
      return;
    }
    const rect = containerEl?.getBoundingClientRect();
    if (rect) {
      const panelHeight = Math.min(280, Math.max(120, filtered.length * 40 + (searchable ? 56 : 8)));
      const spaceBelow = window.innerHeight - rect.bottom;
      openUp = spaceBelow < panelHeight && rect.top > panelHeight;
    }
    query = '';
    highlightedIndex = filtered.findIndex((o) => o.value === value);
    open = true;
  }

  function select(opt: SelectOption) {
    if (opt.disabled) return;
    value = opt.value;
    close();
  }

  function close() {
    open = false;
    query = '';
    highlightedIndex = -1;
  }

  function scrollHighlightIntoView() {
    // Works via scrollIntoView in the effect below.
  }

  $effect(() => {
    if (open && highlightedIndex >= 0) {
      containerEl?.querySelector<HTMLElement>('[data-highlighted="true"]')?.scrollIntoView({ block: 'nearest' });
    }
  });

  function onKeydown(e: KeyboardEvent) {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      } else if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
        // Type-to-open + search (for searchable) or jump to the first match.
        query = searchable ? e.key : '';
        highlightedIndex = searchable ? 0 : filtered.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
        open = true;
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      highlightedIndex = Math.min(highlightedIndex + 1, filtered.length - 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      highlightedIndex = Math.max(highlightedIndex - 1, 0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const opt = filtered[highlightedIndex];
      if (opt) select(opt);
    } else if (e.key === 'Home') {
      e.preventDefault();
      highlightedIndex = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      highlightedIndex = filtered.length - 1;
    } else if (e.key === 'Tab') {
      close();
    }
  }

  function onSearchKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === 'Escape') {
      onKeydown(e);
    }
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="relative" bind:this={containerEl}>
  <button
    type="button"
    {id}
    class="select-trigger"
    class:select-trigger-open={open}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={includeSelectionInLabel ? [label, selectedLabel].filter(Boolean).join(', ') : label || selectedLabel}
    {disabled}
    onclick={toggle}
    onkeydown={onKeydown}
  >
    <span class="truncate {value ? '' : 'text-gray-500'}">{selectedLabel}</span>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="shrink-0 transition-transform {open ? 'rotate-180' : ''}">
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  </button>

  {#if open}
    <button type="button" class="fixed inset-0 z-40 cursor-default" aria-hidden="true" tabindex="-1" onclick={close}></button>

    <div class="select-panel z-50 {openUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}" role="listbox" aria-label={label}>
      {#if searchable}
        <div class="p-2 border-b border-border">
          <input
            type="text"
            bind:value={query}
            placeholder={searchPlaceholder}
            class="input-base py-2 text-sm"
            onkeydown={onSearchKeydown}
            onclick={(e) => e.stopPropagation()}
          />
        </div>
      {/if}

      <ul class="max-h-[240px] overflow-y-auto py-1">
        {#each filtered as opt, i (opt.value)}
          <li>
            <button
              type="button"
              role="option"
              aria-selected={opt.value === value}
              data-highlighted={i === highlightedIndex}
              class="select-option"
              class:select-option-highlighted={i === highlightedIndex}
              class:select-option-selected={opt.value === value}
              {disabled}
              onmouseenter={() => (highlightedIndex = i)}
              onclick={() => select(opt)}
            >
              <span class="truncate flex-1 text-left">{opt.label}</span>
              {#if opt.value === value}
                <span class="text-gold text-xs shrink-0">✓</span>
              {/if}
            </button>
          </li>
        {/each}

        {#if filtered.length === 0}
          <li class="px-3.5 py-2.5 text-xs text-gray-400">—</li>
        {/if}
      </ul>
    </div>
  {/if}
</div>
