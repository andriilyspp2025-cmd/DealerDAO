<script lang="ts">
import { sitePath } from '../../lib/site-path';
import type { LiveRoom, HealthStatus } from '../../constants/liveRooms';
import { roomPhotos, studioPhotos } from '../../data/studio';
import { HEALTH_STATUS_LABELS } from '../../constants/liveRooms';

interface Props {
  room: LiveRoom;
  headingLevel?: 2 | 3;
}

let { room, headingLevel = 3 }: Props = $props();
const heading = $derived(`h${headingLevel}`);
const photoId = $derived(roomPhotos[room.gameType]);
const photo = $derived(studioPhotos[photoId]);

const healthFillClass: Record<HealthStatus, string> = {
  healthy: 'health-fill-healthy',
  watch: 'health-fill-watch',
  low: 'health-fill-low'
};

const healthTextClass: Record<HealthStatus, string> = {
  healthy: 'text-success',
  watch: 'text-warning',
  low: 'text-error'
};

function formatUsdt(value: number): string {
  return value.toLocaleString('en-US');
}
</script>

<article class="room-tilt card-glass-interactive flex flex-col" data-room-tilt>
  <div class="flex items-center justify-between">
    <span class="badge-live live-label">Live</span>
    <span class="badge-verified">✓ <span data-scramble>{room.cvScore}</span></span>
  </div>

  <div class="room-preview mt-4 aspect-video rounded-md border border-border">
    <img src={sitePath(`/assets/studio/${photoId}-small.webp`)} alt={photo.alt} width="384" height="384" loading="lazy" decoding="async" />
  </div>

  <div class="mt-4">
    <svelte:element this={heading} class="text-base sm:text-lg font-bold text-white">{room.title}</svelte:element>
    <span class="text-xs text-gray-400">{room.dealerName} · {room.gameLabel}</span>
  </div>

  <div class="mt-4 space-y-3 flex-1">
    <div>
      <div class="flex justify-between items-center text-xs mb-1.5">
        <span id={`bankroll-health-${room.id}-${headingLevel}`} class="text-gray-400 uppercase tracking-wider font-semibold">Bankroll health</span>
        <span class={`font-bold ${healthTextClass[room.health.status]}`}>
          {HEALTH_STATUS_LABELS[room.health.status]}
        </span>
      </div>
      <div class="health-bar-track">
        <div
          class={healthFillClass[room.health.status]}
          style={`width: ${room.health.pct}%`}
          role="progressbar"
          aria-labelledby={`bankroll-health-${room.id}-${headingLevel}`}
          aria-valuenow={room.health.pct}
          aria-valuemin="0"
          aria-valuemax="100"
        ></div>
      </div>
    </div>

    <div class="flex justify-between items-center text-xs">
      <span class="text-gray-400 uppercase tracking-wider font-semibold">Bankroll</span>
      <span class="font-mono font-bold text-white" data-scramble>{formatUsdt(room.bankrollUsdt)} USDT</span>
    </div>

    <div class="flex justify-between items-center text-xs">
      <span class="text-gray-400 uppercase tracking-wider font-semibold">Bet limits</span>
      <span class="font-mono text-gray-300">{room.minBet} — {room.maxBet} USDT</span>
    </div>
  </div>

  <a href={sitePath(`/room/${room.id}`)} class="btn-gold w-full mt-5">
    Watch live stream <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l8-8m-6 0h6v6"/></svg>
  </a>
</article>
