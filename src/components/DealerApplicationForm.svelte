<script lang="ts">
  import EditorialIcon from './icons/EditorialIcon.svelte';
  import { DEALER_APP_TEXT } from '../constants/dealerApp';
  import { session as playerSession } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import { t } from '../stores/langStore';
  import StepProgress from './dealer-app/StepProgress.svelte';
  import Step1Experience from './dealer-app/Step1Experience.svelte';
  import Step2Tech from './dealer-app/Step2Tech.svelte';
  import Step3ProvablyFair from './dealer-app/Step3ProvablyFair.svelte';
  import Step4LegalChecklist from './dealer-app/Step4LegalChecklist.svelte';
  import StepNavigationButtons from './dealer-app/StepNavigationButtons.svelte';
  import ApplicationSuccess from './dealer-app/ApplicationSuccess.svelte';

  let session = $derived($playerSession);

  let step = $state(1);

  // Step 1: Experience
  let dealerName = $state('');
  let dealerEmail = $state('');
  let hasExperience = $state('yes');
  let games = $state({ blackjack: true, roulette: false, baccarat: false, poker: false });
  let englishLevel = $state('intermediate');

  // Step 2: Tech
  let streamFormat = $state('webrtc');
  let internetSpeed = $state('50+');
  let hasCamera = $state(true);
  let hasMic = $state(true);

  // Step 3: Provably Fair
  let knowsProvablyFair = $state(true);
  let acceptsCvMonitoring = $state(true);
  let acceptsRecording = $state(true);

  // Step 4: Legal Checkboxes (None checked by default!)
  let agreeDealerAgreement = $state(false);
  let agreeTerms = $state(false);
  let agreeAml = $state(false);
  let agreeArbitrage = $state(false);
  let agreeAge = $state(false);

  let isSubmitted = $state(false);
  let errorMessage = $state('');

  function nextStep() {
    errorMessage = '';
    if (step === 1 && (!dealerName.trim() || !dealerEmail.trim())) {
      errorMessage = DEALER_APP_TEXT.errors.requiredFields;
      return;
    }
    step += 1;
  }

  function prevStep() {
    errorMessage = '';
    step -= 1;
  }

  function handleSubmit() {
    if (!agreeDealerAgreement || !agreeTerms || !agreeAml || !agreeArbitrage || !agreeAge) {
      errorMessage = DEALER_APP_TEXT.errors.requiredLegal;
      return;
    }
    isSubmitted = true;
  }
</script>

<div class="card-glass border-border-gold max-w-3xl mx-auto p-6 sm:p-10">
  {#if !session}
    <div class="text-center py-10 space-y-4">
      <div><EditorialIcon name="lock" size={44} /></div>
      <h3 class="text-lg font-bold text-white">{$t('authSignInTitle')}</h3>
      <p class="text-sm text-gray-400 max-w-sm mx-auto">{$t('dealerSignInRequired')}</p>
      <button type="button" class="btn-gold px-6 py-2.5" onclick={() => modalStore.open('auth')}>
        {$t('authSignInButton')}
      </button>
    </div>
  {:else if isSubmitted}
    <ApplicationSuccess {dealerName} {dealerEmail} />
  {:else}
    <StepProgress {step} />

    {#if step === 1}
      <Step1Experience bind:dealerName bind:dealerEmail bind:hasExperience bind:games bind:englishLevel />
    {:else if step === 2}
      <Step2Tech bind:streamFormat bind:internetSpeed bind:hasCamera bind:hasMic />
    {:else if step === 3}
      <Step3ProvablyFair bind:knowsProvablyFair bind:acceptsCvMonitoring bind:acceptsRecording />
    {:else if step === 4}
      <Step4LegalChecklist bind:agreeDealerAgreement bind:agreeTerms bind:agreeAml bind:agreeArbitrage bind:agreeAge />
    {/if}

    {#if errorMessage}
      <div class="alert-error my-4">
        {errorMessage}
      </div>
    {/if}

    <StepNavigationButtons {step} onPrev={prevStep} onNext={nextStep} onSubmit={handleSubmit} />
  {/if}
</div>
