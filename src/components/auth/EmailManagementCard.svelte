<script lang="ts">
  import EditorialIcon from '../icons/EditorialIcon.svelte';
  import { type PlayerSession } from "../../stores/authStore";
  import { getSupabase } from "../../lib/supabase";
  import { playerText } from "../../i18n/player";
  import { AUTH_TEXT } from "../../constants/auth";

  let { session }: { session: PlayerSession } = $props();

  let dashboardEmail = $state("");
  let emailStatusMsg = $state("");

  async function handleAddEmail() {
    if (
      !dashboardEmail ||
      !dashboardEmail.includes("@") ||
      !dashboardEmail.includes(".")
    ) {
      emailStatusMsg = AUTH_TEXT.dashboard.emailInvalidError;
      return;
    }
    try {
      const { error } = await getSupabase().auth.updateUser({
        email: dashboardEmail.trim(),
      });
      emailStatusMsg = error
        ? "Unable to update email. Please try again."
        : "Check both email addresses to confirm this change.";
    } catch {
      emailStatusMsg = "Unable to update email. Please try again.";
    }
  }
</script>

<div class="space-y-2">
  {#if session.email}
    <!-- ALREADY LINKED: Never prompt again! -->
    <div class="email-linked-box">
      <div class="flex items-center gap-2 text-gray-200">
        <EditorialIcon name="mail" size={20} />
        <span>{AUTH_TEXT.dashboard.emailLinkedTitle}</span>
        <code
          class="text-accent-green font-mono font-semibold bg-black/40 px-2 py-0.5 rounded"
          >{session.email}</code
        >
      </div>
      <span class="text-accent-green font-semibold"
        >{AUTH_TEXT.dashboard.emailLinkedBadge}</span
      >
    </div>
  {:else}
    <!-- SKIPPED ON STEP 1: Offer delayed linking -->
    <div class="email-prompt-box">
      <div class="flex items-center justify-between">
        <strong class="text-white text-sm"
          ><EditorialIcon name="mail" size={20} /> {AUTH_TEXT.dashboard.emailAddPromptTitle}</strong
        >
        <span
          class="text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded text-[11px]"
          >{AUTH_TEXT.dashboard.emailNotLinkedBadge}</span
        >
      </div>
      <p class="text-gray-400">
        {AUTH_TEXT.dashboard.emailAddPromptDesc}
      </p>
      <div class="flex gap-2 pt-1">
        <input
          type="email"
          bind:value={dashboardEmail}
          placeholder="your@email.com"
          class="input-base text-xs py-2 flex-1"
        />
        <button
          type="button"
          class="btn-gold text-xs px-4 py-2"
          onclick={handleAddEmail}>{AUTH_TEXT.dashboard.emailSaveButton}</button
        >
      </div>
      {#if emailStatusMsg}
        <span class="text-accent-red text-xs block"
          >{$playerText(emailStatusMsg)}</span
        >
      {/if}
    </div>
  {/if}
</div>
