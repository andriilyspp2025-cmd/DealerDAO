<script lang="ts">
  import { DEALER_APP_TEXT } from '../constants/dealerApp';
  import { session, type PlayerSession, authStore } from '../stores/authStore';
  import { modalStore } from '../stores/modalStore';
  import { t } from '../stores/langStore';
  import StepProgress from './dealer-app/StepProgress.svelte';
  import Step1Experience from './dealer-app/Step1Experience.svelte';
  import Step2Tech from './dealer-app/Step2Tech.svelte';
  import Step3ProvablyFair from './dealer-app/Step3ProvablyFair.svelte';
  import Step4LegalChecklist from './dealer-app/Step4LegalChecklist.svelte';
  import StepNavigationButtons from './dealer-app/StepNavigationButtons.svelte';
  import ApplicationSuccess from './dealer-app/ApplicationSuccess.svelte';

  let currentSession = $state<PlayerSession | null>(null);
  
  let sessionUnsubscribe: () => void;
  sessionUnsubscribe = session.subscribe((v) => {
    currentSession = v;
    authStore.setSession(v);
  });

  let step = $state(1);

  // Step 1: Experience
  let dealerName = $state('');
  let yearsOfExperience = $state(0);
  let tableTypes = $state<string[]>([]);
  let gameTypes = $state<string[]>([]);
  let monthlyVolume = $state('');
  let audience = $state<string[]>([]);
  let platforms = $state<string[]>([]);

  // Step 2: Tech
  let techStack = $state<string[]>([]);
  let hasAI = $state(false);
  let aiDetails = $state('');
  let serverType = $state('');
  let hasVPS = $state(false);
  let otherTech = $state('');

  // Step 3: Provably Fair
  let hasProvablyFair = $state(false);
  let pfType = $state('');
  let pfSource = $state('');
  let pfDetails = $state('');

  // Step 4: Legal
  let hasLicense = $state(false);
  let licenseType = $state('');
  let jurisdiction = $state('');
  let hasKYC = $state(false);
  let hasAML = $state(false);
  let otherLegal = $state('');

  // Final
  let applicationId = $state('');
  let isSubmitting = $state(false);

  // Navigation
  function nextStep() {
    if (step < 4) step++;
  }

  function prevStep() {
    if (step > 1) step--;
  }

  function goToStep(s: number) {
    step = s;
  }

  // Validate current step
  function isStepValid(): boolean {
    switch (step) {
      case 1:
        return dealerName.trim() !== '' && yearsOfExperience > 0 && tableTypes.length > 0 && monthlyVolume.trim() !== '';
      case 2:
        return techStack.length > 0 || serverType.trim() !== '';
      case 3:
        return hasProvablyFair || pfDetails.trim() !== '';
      case 4:
        return jurisdiction.trim() !== '';
      default:
        return false;
    }
  }

  // Application actions
  function saveDraft() {
    // TODO: Save to localStorage or backend
  }

  function submitApplication() {
    isSubmitting = true;
    // TODO: Submit to backend
    setTimeout(() => {
      applicationId = 'APP-' + Math.random().toString(36).substr(2, 9).toUpperCase();
      isSubmitting = false;
    }, 1500);
  }
</script>

<div class="card-glass border-border-gold max-w-3xl mx-auto p-6 sm:p-10">
  {#if !currentSession}
    <div class="text-center py-10 space-y-4">
      <div class="text-4xl">🔐</div>
      <h3 class="text-lg font-bold text-white">{$t('authSignInTitle')}</h3>
      <p class="text-gray-400">{$t('authSignInRequired')}</p>
    </div>
  {:else}
    {#if !applicationId}
      <div class="space-y-6">
        <!-- Progress Bar -->
        <StepProgress current={step} total={4} />

        <!-- Step Content -->
        {#if step === 1}
          <Step1Experience
            bind:dealerName
            bind:yearsOfExperience
            bind:tableTypes
            bind:gameTypes
            bind:monthlyVolume
            bind:audience
            bind:platforms
          />
        {:else if step === 2}
          <Step2Tech
            bind:techStack
            bind:hasAI
            bind:aiDetails
            bind:serverType
            bind:hasVPS
            bind:otherTech
          />
        {:else if step === 3}
          <Step3ProvablyFair
            bind:hasProvablyFair
            bind:pfType
            bind:pfSource
            bind:pfDetails
          />
        {:else if step === 4}
          <Step4LegalChecklist
            bind:hasLicense
            bind:licenseType
            bind:jurisdiction
            bind:hasKYC
            bind:hasAML
            bind:otherLegal
          />
        {/if}

        <!-- Navigation Buttons -->
        <StepNavigationButtons
          currentStep={step}
          isValid={isStepValid()}
          onNext={nextStep}
          onPrev={prevStep}
          onSave={saveDraft}
          onSubmit={submitApplication}
        />
      </div>
    {:else}
      <ApplicationSuccess {applicationId} onBack={() => (applicationId = '')} />
    {/if}
  {/if}
</div>
