<script lang="ts">
  import { DEALER_APP_TEXT } from '../constants/dealerApp';
  import { session, type PlayerSession } from '../stores/authStore';
  import { t } from '../stores/langStore';
  import StepProgress from './dealer-app/StepProgress.svelte';
  import Step1Experience from './dealer-app/Step1Experience.svelte';
  import Step2Tech from './dealer-app/Step2Tech.svelte';
  import Step3ProvablyFair from './dealer-app/Step3ProvablyFair.svelte';
  import Step4LegalChecklist from './dealer-app/Step4LegalChecklist.svelte';
  import StepNavigationButtons from './dealer-app/StepNavigationButtons.svelte';
  import ApplicationSuccess from './dealer-app/ApplicationSuccess.svelte';

  let step = $state(1);
  const currentSession = $session;
  let dealerName = $state('');
  let yearsOfExperience = $state(0);
  let tableTypes = $state<string[]>([]);
  let gameTypes = $state<string[]>([]);
  let monthlyVolume = $state('');
  let audience = $state<string[]>([]);
  let platforms = $state<string[]>([]);
  let techStack = $state<string[]>([]);
  let hasAI = $state(false);
  let aiDetails = $state('');
  let serverType = $state('');
  let hasVPS = $state(false);
  let otherTech = $state('');
  let hasProvablyFair = $state(false);
  let pfType = $state('');
  let pfSource = $state('');
  let pfDetails = $state('');
  let hasLicense = $state(false);
  let licenseType = $state('');
  let jurisdiction = $state('');
  let hasKYC = $state(false);
  let hasAML = $state(false);
  let otherLegal = $state('');
  let applicationId = $state('');
  let isSubmitting = $state(false);

  function nextStep() { if (step < 4) step++; }
  function prevStep() { if (step > 1) step--; }

  function isStepValid(): boolean {
    switch (step) {
      case 1: return dealerName.trim() !== '' && yearsOfExperience > 0 && tableTypes.length > 0 && monthlyVolume.trim() !== '';
      case 2: return techStack.length > 0 || serverType.trim() !== '';
      case 3: return hasProvablyFair || pfDetails.trim() !== '';
      case 4: return jurisdiction.trim() !== '';
      default: return false;
    }
  }

  function submitApplication() {
    isSubmitting = true;
    setTimeout(() => {
      applicationId = 'APP-' + Math.random().toString(36).substr(2, 9).toUpperCase();
      isSubmitting = false;
    }, 1500);
  }
</script>

<div class="card-glass border-border-gold max-w-3xl mx-auto p-6 sm:p-10">
  {#if !currentSession}
    <div class="text-center py-10 space-y-4">
      <h2 class="text-2xl font-bold text-white">{$t('dealerSignInRequired')}</h2>
    </div>
  {:else if !applicationId}
    <div class="space-y-6">
      <div class="text-center">
        <h1 class="text-2xl font-bold text-white">{DEALER_APP_TEXT.title}</h1>
        <p class="text-gray-400">{DEALER_APP_TEXT.subtitle}</p>
      </div>
      <StepProgress current={step} total={4} text={DEALER_APP_TEXT.stepOf} />
      <div class="space-y-6">
        {#if step === 1}
          <Step1Experience bind:dealerName bind:yearsOfExperience bind:tableTypes bind:gameTypes bind:monthlyVolume bind:audience bind:platforms />
        {:else if step === 2}
          <Step2Tech bind:techStack bind:hasAI bind:aiDetails bind:serverType bind:hasVPS bind:otherTech />
        {:else if step === 3}
          <Step3ProvablyFair bind:hasProvablyFair bind:pfType bind:pfSource bind:pfDetails />
        {:else if step === 4}
          <Step4LegalChecklist bind:hasLicense bind:licenseType bind:jurisdiction bind:hasKYC bind:hasAML bind:otherLegal />
        {/if}
        <StepNavigationButtons step={step} canContinue={isStepValid()} isSubmitting={isSubmitting} onNext={nextStep} onPrev={prevStep} onSubmit={submitApplication} />
      </div>
    </div>
  {:else}
    <ApplicationSuccess name={currentSession.nickname} applicationId={applicationId} />
  {/if}
</div>
