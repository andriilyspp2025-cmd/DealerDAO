<script lang="ts">
  import type { PlayerSession } from '../../stores/authStore';
  import IconShield from '../icons/IconShield.svelte';
  import PlayerProfileCard from './PlayerProfileCard.svelte';
  import EmailManagementCard from './EmailManagementCard.svelte';
  import TierStepper from './TierStepper.svelte';
  import SecurityStage2Card from './SecurityStage2Card.svelte';
  import KycStage3Card from './KycStage3Card.svelte';

  let { session }: { session: PlayerSession } = $props();
</script>

<div class="space-y-4">
  <div class="flex items-center gap-3 pb-3 border-b border-border">
    <div class="icon-box-gold">
      <IconShield size={40} />
    </div>
    <div>
      <h2 class="text-base font-bold text-white leading-tight">Security & limits center</h2>
      <p class="text-[11px] text-gray-400">Progressive withdrawal levels</p>
    </div>
  </div>

  <PlayerProfileCard {session} />
  <EmailManagementCard {session} />
  <TierStepper {session} />
  <SecurityStage2Card {session} />
  <KycStage3Card {session} />
</div>
