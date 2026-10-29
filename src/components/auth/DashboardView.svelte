<script lang="ts">
  import { authStore, type PlayerSession } from '../../stores/authStore';
  import { AUTH_TEXT } from '../../constants/auth';
  import IconShield from '../icons/IconShield.svelte';
  import PlayerProfileCard from './PlayerProfileCard.svelte';
  import EmailManagementCard from './EmailManagementCard.svelte';
  import TierStepper from './TierStepper.svelte';
  import SecurityStage2Card from './SecurityStage2Card.svelte';
  import KycStage3Card from './KycStage3Card.svelte';

  let { session }: { session: PlayerSession } = $props();
</script>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <div class="flex items-center gap-3">
      <div class="icon-box-gold">
        <IconShield />
      </div>
      <div>
        <h2 class="text-xl font-bold text-white">{AUTH_TEXT.dashboard.title}</h2>
        <p class="text-xs text-gray-400">{AUTH_TEXT.dashboard.subtitle}</p>
      </div>
    </div>
    <button 
      type="button" 
      class="btn-secondary text-xs px-3 py-1.5 hover:text-accent-red hover:border-accent-red/40"
      onclick={() => authStore.logout()}
    >{AUTH_TEXT.dashboard.logoutButton}</button>
  </div>

  <PlayerProfileCard {session} />
  <EmailManagementCard {session} />
  <TierStepper {session} />
  <SecurityStage2Card {session} />
  <KycStage3Card {session} />
</div>
