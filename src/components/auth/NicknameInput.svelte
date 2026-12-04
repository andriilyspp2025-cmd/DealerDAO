<script lang="ts">
  import EditorialIcon from '../icons/EditorialIcon.svelte';
  import { AUTH_TEXT, RANDOM_NICKNAMES } from '../../constants/auth';

  let { nickname = $bindable('') }: { nickname: string } = $props();

  function randomize() {
    const pick = RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)];
    const num = Math.floor(10 + Math.random() * 90);
    nickname = `${pick}_${num}`;
  }
</script>

<div>
  <div class="flex justify-between items-center mb-1.5">
    <label for="player-nickname-input" class="form-label mb-0">{AUTH_TEXT.guest.nicknameLabel} <span class="text-gold">*</span></label>
    {#if nickname.trim().length >= 3}
      <span class="text-[11px] text-accent-green font-medium">{AUTH_TEXT.guest.nicknameAvailable}</span>
    {/if}
  </div>
  <div class="relative flex items-center">
    <input 
      id="player-nickname-input" 
      type="text" 
      bind:value={nickname} 
      required 
      minlength="3" 
      maxlength="25"
      placeholder={AUTH_TEXT.guest.nicknamePlaceholder}
      class="input-base pr-10"
    />
    <button 
      type="button" 
      class="absolute right-2 text-lg hover:scale-110 active:scale-95 transition-transform"
      onclick={randomize}
      title={AUTH_TEXT.guest.nicknameRandomizeTitle}
    ><EditorialIcon name="dice" size={24} /></button>
  </div>
</div>
