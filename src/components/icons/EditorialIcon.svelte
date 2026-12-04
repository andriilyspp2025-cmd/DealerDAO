<script module lang="ts">
  const paths = {
    alert: 'M12 3 2.5 20h19L12 3Zm0 6v4m0 3v.1',
    card: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 9h18m-14 6h4',
    chart: 'M4 4v16h16M8 15v-3m4 3V9m4 6V6m4 9v-5',
    cookie: 'M20.5 12A4.5 4.5 0 0 1 16 7.5 4.5 4.5 0 0 1 12 3a9 9 0 1 0 9 9Zm-10-4v.1m-4 4v.1m4 4v.1m5-2v.1',
    dice: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm2 5v.1m8 0V8m-4 4v.1m-4 4V16m8 0v.1',
    document: 'M6 3h8l4 4v14H6V3Zm8 0v5h4M9 12h6m-6 4h6',
    link: 'M10 13.5 14 9.5m-5 7.5-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m3-2 1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0',
    lock: 'M6 10h12v11H6V10Zm2 0V7a4 4 0 1 1 8 0v3m-4 5v2',
    mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm-1 2 9 6 9-6',
    scan: 'M8 4H4v4m12-4h4v4m0 8v4h-4m-8 0H4v-4m7-8h2l3 4-3 4h-2l-3-4 3-4Z',
    search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.8 4.2L20 20',
    shield: 'M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Zm-3 9 2 2 4-4',
    target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-4 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-5 0v.1',
    user: 'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM5 20v-2a7 7 0 0 1 14 0v2',
    vault: 'M4 4h16v16H4V4Zm11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-3-3V7m0 10v-2m3-3h2m-10 0h2',
  } as const;

  export type EditorialGlyph = keyof typeof paths;
</script>

<script lang="ts">
  let { name, size = 24 }: { name: EditorialGlyph; size?: number } = $props();
</script>

<svg class="editorial-icon" width={size} height={size} viewBox="-6 -6 36 36" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  <rect x="-5" y="-5" width="34" height="34" opacity=".55" vector-effect="non-scaling-stroke" />
  <path d={paths[name]} vector-effect="non-scaling-stroke" />
</svg>

<style>
  .editorial-icon { display: inline-block; flex: none; vertical-align: middle; color: #004225; }
  :global(.dark) .editorial-icon { color: #a6824a; }
</style>
