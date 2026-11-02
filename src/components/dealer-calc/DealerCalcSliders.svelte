<script lang="ts">
  import { DEALER_CALC_TEXT } from '../../constants/dealerCalc';

  let {
    streamHours = $bindable(4),
    playersCount = $bindable(4),
    avgBet = $bindable(25)
  }: {
    streamHours: number;
    playersCount: number;
    avgBet: number;
  } = $props();

  const s = DEALER_CALC_TEXT.sliders;
</script>

<div class="lg:col-span-7 space-y-6">
  <div>
    <h3 class="text-xl font-bold text-white mb-1">{s.title}</h3>
    <p class="text-xs text-gray-400">{s.description}</p>
  </div>

  <!-- Slider 1: Hours -->
  <div class="space-y-2">
    <div class="flex justify-between items-center text-xs">
      <span class="text-gray-300 font-semibold">{s.hoursLabel}</span>
      <span class="text-gold font-bold font-mono text-sm">{streamHours}<span> {s.hoursUnit}</span></span>
    </div>
    <input 
      type="range" 
      min="1" 
      max="12" 
      step="1" 
      bind:value={streamHours} 
      class="w-full accent-gold cursor-pointer"
    />
    <div class="flex justify-between text-[10px] text-gray-500">
      {#each s.hoursSteps as step}
        <span>{step}</span>
      {/each}
    </div>
  </div>

  <!-- Slider 2: Players -->
  <div class="space-y-2">
    <div class="flex justify-between items-center text-xs">
      <span class="text-gray-300 font-semibold">{s.playersLabel}</span>
      <span class="text-gold font-bold font-mono text-sm">{playersCount}<span> {s.playersUnit}</span></span>
    </div>
    <input 
      type="range" 
      min="1" 
      max="7" 
      step="1" 
      bind:value={playersCount} 
      class="w-full accent-gold cursor-pointer"
    />
    <div class="flex justify-between text-[10px] text-gray-500">
      {#each s.playersSteps as step}
        <span>{step}</span>
      {/each}
    </div>
  </div>

  <!-- Slider 3: Average Bet -->
  <div class="space-y-2">
    <div class="flex justify-between items-center text-xs">
      <span class="text-gray-300 font-semibold">{s.betLabel}</span>
      <span class="text-gold font-bold font-mono text-sm">${avgBet} {s.betUnit}</span>
    </div>
    <input 
      type="range" 
      min="5" 
      max="200" 
      step="5" 
      bind:value={avgBet} 
      class="w-full accent-gold cursor-pointer"
    />
    <div class="flex justify-between text-[10px] text-gray-500">
      {#each s.betSteps as step}
        <span>{step}</span>
      {/each}
    </div>
  </div>
</div>
