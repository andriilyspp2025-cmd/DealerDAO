<script lang="ts">
  import type { GameType } from '../../constants/liveRooms';
  import { roomPhotos, studioPhotos } from '../../data/studio';
  import { sitePath } from '../../lib/site-path';

  let { game, score, caption }: { game: GameType; score: string; caption?: string } = $props();
  const photoId = $derived(roomPhotos[game]);
  const photo = $derived(studioPhotos[photoId]);
</script>

<div class="room-media">
  <img src={sitePath(`/assets/studio/${photoId}-small.webp`)} srcset={`${sitePath(`/assets/studio/${photoId}-small.webp`)} 384w, ${sitePath(`/assets/studio/${photoId}.webp`)} 512w`} sizes={caption ? '(min-width: 550px) 512px, 92vw' : '(min-width: 1024px) 320px, (min-width: 768px) 45vw, 84vw'} alt={photo.alt} width="512" height="512" loading="lazy" decoding="async" />
  <div class="cv-hud" data-cv-hud>
    <svg width="12" height="11" viewBox="0 0 12 11" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M2 10V7m4 3V4m4 6V1" /></svg>
    <span data-scramble>{score}</span>
  </div>
  {#if caption}<span class="room-caption">{caption}</span>{/if}
</div>

<style>
  .room-media {
    position: relative;
    overflow: hidden;
    aspect-ratio: 16 / 9;
    border: 1px solid var(--editorial-rule);
    background: #162119;
    --hud-surface: #f4f0e7ec;
    --hud-ink: #004225;
    --hud-signal: #004225;
  }
  :global(.dark) .room-media {
    --hud-surface: #101610eb;
    --hud-ink: #f5e7c6;
    --hud-signal: #a6824a;
  }
  img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .cv-hud, .room-caption {
    position: absolute;
    background: var(--hud-surface);
    color: var(--hud-ink);
    font: 650 .68rem/1.35 ui-monospace, monospace;
  }
  .cv-hud {
    inset: .55rem .55rem auto auto;
    display: inline-flex;
    align-items: center;
    gap: .42rem;
    padding: .35rem .55rem;
    backdrop-filter: blur(8px);
    white-space: nowrap;
  }
  .cv-hud svg { color: var(--hud-signal); }
  .cv-hud::before, .cv-hud::after {
    content: "";
    position: absolute;
    inset-block: 0;
    width: 4px;
    border-block: 1px solid var(--hud-signal);
  }
  .cv-hud::before { inset-inline-start: 0; border-inline-start: 1px solid var(--hud-signal); }
  .cv-hud::after { inset-inline-end: 0; border-inline-end: 1px solid var(--hud-signal); }
  .room-caption { inset: auto auto .55rem .55rem; padding: .3rem .5rem; }
</style>
