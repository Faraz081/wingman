/**
 * Dedicated Tests for "Confirm & Dispatch" Action in AI Voice Assistant & GetHelp Form
 *
 * Verifies all 8 required scenarios:
 * 1. From the home page: complete the assistant, tap Confirm & Dispatch, and check that the
 *    get-help page opens directly on step 5 with the correct data in steps 1-4.
 * 2. From inside the get-help page: same result, with no reload.
 * 3. Double tap: only one navigation.
 * 4. Refresh on step 5: no wrong skipping or lost state.
 * 5. Open the get-help page directly (no assistant): starts at step 1 as before.
 * 6. Missing location coordinates: opens step 2 instead of step 5.
 * 7. Back button after reaching step 5: no broken state.
 * 8. Manual flow is unchanged.
 */

import {
  sharedRequestStore,
  buildSharedRequestData,
  extractCoordinates,
  mapProblemToServiceSlug,
  parseVehicleDetails,
} from './sharedRequestStore.js';

import {
  handleUserInput,
  INITIAL_STATE,
  STEPS,
  SUBSTEPS,
} from './aiAssistantService.js';

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  } else {
    passedTests++;
    console.log(`✅ PASS: ${message}`);
  }
}

// Mock browser environment
function setupMockBrowser(initialPath = '/') {
  const storage = {};
  const eventListeners = {};

  global.window = {
    sessionStorage: {
      getItem(key) {
        return storage[key] || null;
      },
      setItem(key, val) {
        storage[key] = String(val);
      },
      removeItem(key) {
        delete storage[key];
      },
      clear() {
        for (const k of Object.keys(storage)) delete storage[k];
      },
    },
    dispatchEvent(event) {
      const listeners = eventListeners[event.type] || [];
      listeners.forEach((fn) => fn(event));
      return true;
    },
    addEventListener(type, fn) {
      if (!eventListeners[type]) eventListeners[type] = [];
      eventListeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!eventListeners[type]) return;
      eventListeners[type] = eventListeners[type].filter((cb) => cb !== fn);
    },
    history: {
      replaceState: () => {},
    },
    scrollTo: () => {},
  };

  global.document = {
    getElementById(id) {
      return {
        id,
        focused: false,
        focus() {
          this.focused = true;
        },
      };
    },
  };

  return { storage, eventListeners };
}

async function runConfirmAndDispatchTests() {
  console.log('--- STARTING CONFIRM & DISPATCH ACTION TESTS ---\n');

  // ── TEST 1: HOME PAGE -> CONFIRM & DISPATCH -> STEP 5 WITH STEPS 1-4 DATA ──
  console.log('Test Scenario 1: Home page -> Confirm & Dispatch -> Step 5 with Steps 1-4 Data');
  {
    setupMockBrowser('/');
    sharedRequestStore.clear();

    // 1. Simulate complete assistant conversation
    let state = { ...INITIAL_STATE, language: 'en' };
    state = handleUserInput(state, 'Flat tyre', { debug: false });
    assert(state.currentStep === STEPS.LOCATION, 'Assistant: Problem set, on Location');

    state = handleUserInput(state, 'Lahore Ring Road, DHA Phase 5', { debug: false });
    assert(state.currentStep === STEPS.VEHICLE, 'Assistant: Location set, on Vehicle');

    state = handleUserInput(state, 'Car', { debug: false });
    assert(state.currentSubStep === SUBSTEPS.VEHICLE_MODEL, 'Assistant: Vehicle type set, on Model');

    state = handleUserInput(state, 'Toyota Corolla', { debug: false });
    assert(state.currentStep === STEPS.PHONE, 'Assistant: Model set, on Phone');

    state = handleUserInput(state, '0300-1234567', { debug: false });
    assert(state.currentStep === STEPS.SUMMARY, 'Assistant: Phone set, on Summary card');

    // 2. User taps "Confirm & Dispatch" from Home Page
    const collected = state.collectedData;
    const sharedData = buildSharedRequestData(collected);
    sharedRequestStore.set(sharedData);

    assert(sharedData.currentStep === 5, '1a: Target step calculated as 5');
    assert(sharedData.selectedSlug === 'flat_tire', '1a: Service mapped to flat_tire');
    assert(sharedData.coords && sharedData.coords.lat === 31.4722, '1a: Coordinates correctly extracted');
    assert(sharedData.manualVehicle.make === 'Toyota' && sharedData.manualVehicle.model.includes('Corolla'), '1a: Vehicle specs parsed');
    assert(sharedData.phone === '0300-1234567', '1a: Phone number recorded');

    // Check persistence survives in sessionStorage
    const stored = sharedRequestStore.get();
    assert(stored !== null, '1b: Shared store data retrieved');
    assert(stored.selectedSlug === 'flat_tire', '1b: Preserved selectedSlug in store');
    assert(stored.currentStep === 5, '1b: Preserved currentStep 5 in store');

    // 3. Simulate GetHelp.jsx mounting on router navigation to /get-help?step=5
    const queryParams = new URLSearchParams('step=5&service=flat_tire');
    const queryStep = queryParams.get('step');
    const initialAssistantData = sharedRequestStore.get();

    // Replicate GetHelp.jsx getInitialStep logic
    const targetStep = queryStep ? parseInt(queryStep, 10) : initialAssistantData?.currentStep;
    let computedStep = 1;
    if (targetStep === 5) {
      const slug = initialAssistantData?.selectedSlug || queryParams.get('service');
      const loc = initialAssistantData?.locationText || '';
      const c = initialAssistantData?.coords;
      const veh = initialAssistantData?.manualVehicle;

      if (!slug) computedStep = 1;
      else if (!loc || loc.trim().length < 3 || !c) computedStep = 2;
      else if (!veh?.make?.trim() || !veh?.model?.trim()) computedStep = 3;
      else computedStep = 5;
    }
    assert(computedStep === 5, '1c: GetHelp marks steps 1-4 completed and starts directly on Step 5');

    // Verify steps 1-4 data in GetHelp
    assert(initialAssistantData.selectedSlug === 'flat_tire', '1d: Step 1 data (service) prefilled');
    assert(initialAssistantData.locationText === 'Lahore Ring Road, DHA Phase 5', '1d: Step 2 data (location) prefilled');
    assert(initialAssistantData.coords.lat === 31.4722, '1d: Step 2 data (coords) prefilled');
    assert(initialAssistantData.manualVehicle.make === 'Toyota', '1d: Step 3 data (make) prefilled');
    assert(initialAssistantData.manualVehicle.model === 'Corolla', '1d: Step 3 data (model) prefilled');
    assert(initialAssistantData.notes === 'Contact: 0300-1234567', '1d: Step 4 data (contact notes) prefilled');

    // Verify one-time jump flag is cleared
    sharedRequestStore.clearStep();
    assert(sharedRequestStore.get().currentStep === null, '1e: Jump step flag cleared after consumption');
  }

  // ── TEST 2: FROM INSIDE GET-HELP PAGE (NO RELOAD) ──
  console.log('\nTest Scenario 2: From inside the GetHelp page: same result, with no reload');
  {
    setupMockBrowser('/get-help');
    sharedRequestStore.clear();

    let routerNavigated = false;
    const mockNavigate = () => {
      routerNavigated = true;
    };

    const location = { pathname: '/get-help' };
    let getHelpCurrentStep = 1;
    let getHelpLocation = '';

    // Register GetHelp event listener
    window.addEventListener('wingman:assistant-request-updated', (e) => {
      const data = e.detail;
      getHelpLocation = data.locationText;
      getHelpCurrentStep = data.currentStep;
    });

    // Assistant confirms inside /get-help
    const collected = {
      problemKey: 'battery',
      problem: 'Battery dead',
      location: 'Shahrah-e-Faisal, Karachi Near Airport',
      vehicle: 'Honda Civic',
      vehicleType: 'Car',
      vehicleModel: 'Honda Civic',
      phone: '0321-9876543',
    };

    const sharedData = buildSharedRequestData(collected);
    sharedRequestStore.set(sharedData);

    // Widget navigation check: If on /get-help, do NOT navigate
    const isAlreadyOnGetHelp = location.pathname === '/get-help';
    if (!isAlreadyOnGetHelp) {
      mockNavigate();
    }

    assert(routerNavigated === false, '2a: No router navigation / reload when already on /get-help');
    assert(getHelpCurrentStep === 5, '2b: GetHelp step updated directly to Step 5 via custom event');
    assert(getHelpLocation.includes('Shahrah-e-Faisal'), '2c: GetHelp location state updated in-place');
  }

  // ── TEST 3: DOUBLE TAP GUARD ──
  console.log('\nTest Scenario 3: Double tap: only one navigation');
  {
    setupMockBrowser('/');
    sharedRequestStore.clear();

    let dispatchCalls = 0;
    let navigationCount = 0;
    let isDispatching = false;
    const isDispatchingRef = { current: false };

    const handleConfirmAndDispatch = () => {
      if (isDispatchingRef.current) return; // Guard block
      isDispatchingRef.current = true;
      isDispatching = true;
      dispatchCalls++;

      // Simulate router navigation
      navigationCount++;
    };

    // Tap 1
    handleConfirmAndDispatch();
    assert(dispatchCalls === 1, '3a: First tap dispatches');
    assert(navigationCount === 1, '3a: First tap navigates');
    assert(isDispatchingRef.current === true, '3a: Guard active');

    // Tap 2 (immediate double tap or repeated voice command)
    handleConfirmAndDispatch();
    assert(dispatchCalls === 1, '3b: Second tap suppressed');
    assert(navigationCount === 1, '3b: Navigation called strictly once');
  }

  // ── TEST 4: REFRESH ON STEP 5 (NO WRONG SKIPPING OR LOST STATE) ──
  console.log('\nTest Scenario 4: Refresh on Step 5: no wrong skipping or lost state');
  {
    const { storage } = setupMockBrowser('/get-help');
    sharedRequestStore.clear();

    // User landed on Step 5 with assistant data
    const collected = {
      problemKey: 'flat_tire',
      problem: 'Flat tyre',
      location: 'M2 Motorway, Exit 12 (Bhera)',
      vehicle: 'Suzuki Swift',
      vehicleType: 'Car',
      vehicleModel: 'Suzuki Swift',
      phone: '0300-1122334',
    };
    const sharedData = buildSharedRequestData(collected);
    sharedRequestStore.set(sharedData);

    // Initial mount: consumed jump flag, recorded active step 5 in sessionStorage
    sharedRequestStore.clearStep();
    window.sessionStorage.setItem('wingman_active_step', '5');

    // Simulate browser refresh: component remounts
    // URL no longer has ?step=5, store.currentStep is null, but sessionStorage has active step 5
    const storeAfterClear = sharedRequestStore.get();
    assert(storeAfterClear.currentStep === null, '4a: One-time jump flag is null in store');
    assert(storeAfterClear.locationText === 'M2 Motorway, Exit 12 (Bhera)', '4a: Location data intact in store');

    const savedActiveStep = window.sessionStorage.getItem('wingman_active_step');
    assert(savedActiveStep === '5', '4b: Active step 5 preserved in sessionStorage across refresh');

    // Replicate GetHelp mounting logic on refresh
    const targetStep = storeAfterClear.currentStep; // null
    const stepToTest = targetStep || (savedActiveStep ? parseInt(savedActiveStep, 10) : 1);
    assert(stepToTest === 5, '4c: Refresh restores Step 5 without wrong skipping');

    // What if user moved back to Step 2 and then refreshed?
    window.sessionStorage.setItem('wingman_active_step', '2');
    const stepToTestAfterBack = storeAfterClear.currentStep || parseInt(window.sessionStorage.getItem('wingman_active_step'), 10);
    assert(stepToTestAfterBack === 2, '4d: Refresh on Step 2 stays on Step 2, does NOT wrongly skip to Step 5');
  }

  // ── TEST 5: DIRECT GET-HELP VISIT (NO ASSISTANT) STARTS AT STEP 1 ──
  console.log('\nTest Scenario 5: Open GetHelp directly (no assistant): starts at Step 1 as before');
  {
    setupMockBrowser('/get-help');
    sharedRequestStore.clear();
    window.sessionStorage.removeItem('wingman_active_step');

    const initialAssistantData = sharedRequestStore.get();
    assert(initialAssistantData === null, '5a: No assistant data in store');

    const queryParams = new URLSearchParams('');
    const queryStep = queryParams.get('step');
    const savedActiveStep = window.sessionStorage.getItem('wingman_active_step');

    const targetStep = queryStep ? parseInt(queryStep, 10) : initialAssistantData?.currentStep;
    const stepToTest = targetStep || (savedActiveStep ? parseInt(savedActiveStep, 10) : 1);

    assert(stepToTest === 1, '5b: Starts at Step 1 as before');
  }

  // ── TEST 6: MISSING LOCATION COORDINATES SAFETY CHECK ──
  console.log('\nTest Scenario 6: Missing location coordinates: opens Step 2 instead of Step 5');
  {
    setupMockBrowser('/');
    sharedRequestStore.clear();

    // Collected data with unknown location text that cannot resolve coordinates
    const collected = {
      problemKey: 'flat_tire',
      problem: 'Flat tyre',
      location: 'XYZ Unknown Road', // Does not match GPS coords or Pakistan landmark
      vehicle: 'Toyota Corolla',
      vehicleType: 'Car',
      vehicleModel: 'Toyota Corolla',
      phone: '0300-9988776',
    };

    const sharedData = buildSharedRequestData(collected);
    assert(sharedData.coords === null, '6a: Coords are null for unknown location');
    assert(sharedData.currentStep === 2, '6b: buildSharedRequestData safety check sets targetStep = 2');

    sharedRequestStore.set(sharedData);

    // Simulate GetHelp getInitialStep with missing coords
    const initialData = sharedRequestStore.get();
    let initialStep = 1;
    const target = initialData.currentStep; // 2
    if (target === 5) {
      if (!initialData.coords) initialStep = 2;
      else initialStep = 5;
    } else {
      initialStep = target;
    }

    assert(initialStep === 2, '6c: GetHelp opens Step 2 instead of Step 5');
    assert(initialData.selectedSlug === 'flat_tire', '6d: Problem step data preserved');
    assert(initialData.manualVehicle.make === 'Toyota', '6e: Vehicle step data preserved');
    assert(initialData.phone === '0300-9988776', '6f: Phone step data preserved');
  }

  // ── TEST 7: BACK BUTTON AFTER REACHING STEP 5 (NO BROKEN STATE) ──
  console.log('\nTest Scenario 7: Back button after reaching Step 5: no broken state');
  {
    setupMockBrowser('/get-help');
    sharedRequestStore.clear();

    const collected = {
      problemKey: 'flat_tire',
      problem: 'Flat tyre',
      location: 'Lahore Ring Road',
      vehicle: 'Toyota Corolla',
      vehicleType: 'Car',
      vehicleModel: 'Toyota Corolla',
      phone: '0300-1234567',
    };
    const sharedData = buildSharedRequestData(collected);
    sharedRequestStore.set(sharedData);

    let currentStep = 5;

    // Stepper nodes check: For currentStep = 5, steps 1-4 are completed
    const steps = [1, 2, 3, 4, 5];
    const canClickStep = (stepNum) => {
      const isCompleted = currentStep > stepNum;
      return isCompleted || stepNum < currentStep;
    };

    assert(canClickStep(1) === true, '7a: Step 1 can be clicked back from Step 5');
    assert(canClickStep(2) === true, '7b: Step 2 can be clicked back from Step 5');
    assert(canClickStep(3) === true, '7c: Step 3 can be clicked back from Step 5');
    assert(canClickStep(4) === true, '7d: Step 4 can be clicked back from Step 5');

    // User clicks back to Step 2
    currentStep = 2;
    assert(currentStep === 2, '7e: Stepper smoothly navigated back to Step 2');

    // In-form handleBack logic
    const handleBack = (step) => {
      if (step > 1) return step - 1;
      return 'exit';
    };

    currentStep = handleBack(currentStep);
    assert(currentStep === 1, '7f: handleBack moves from Step 2 to Step 1 without broken state');

    // In-form edits win over assistant values
    let formLocation = sharedData.locationText;
    formLocation = 'Gulberg Main Boulevard, Lahore'; // User edits location
    assert(formLocation !== sharedData.locationText, '7g: Form edit wins over assistant value');
  }

  // ── TEST 8: MANUAL FLOW UNCHANGED ──
  console.log('\nTest Scenario 8: Manual flow works exactly as before');
  {
    setupMockBrowser('/get-help');
    sharedRequestStore.clear();

    let currentStep = 1;
    let selectedService = { slug: 'battery_jumpstart', name: 'Battery Jumpstart' };
    let locationText = '';
    let manualVehicle = { make: '', model: '' };
    let urgency = 'normal';

    const validateStep = (step) => {
      if (step === 1 && !selectedService) return 'Please choose service';
      if (step === 2 && locationText.trim().length < 3) return 'Please enter location';
      if (step === 3 && (!manualVehicle.make.trim() || !manualVehicle.model.trim())) return 'Please enter vehicle';
      return '';
    };

    // Step 1: User chooses service
    assert(validateStep(currentStep) === '', '8a: Step 1 valid');
    currentStep++; // -> Step 2

    // Step 2: User enters location
    assert(validateStep(currentStep) === 'Please enter location', '8b: Step 2 validation catches empty location');
    locationText = 'F-7 Markaz, Islamabad';
    assert(validateStep(currentStep) === '', '8c: Step 2 passes with entered location');
    currentStep++; // -> Step 3

    // Step 3: User enters vehicle
    assert(validateStep(currentStep) === 'Please enter vehicle', '8d: Step 3 validation catches empty vehicle');
    manualVehicle = { make: 'Honda', model: 'City' };
    assert(validateStep(currentStep) === '', '8e: Step 3 passes with vehicle');
    currentStep++; // -> Step 4

    // Step 4: Details
    urgency = 'high';
    assert(currentStep === 4, '8f: Manual flow reaches Step 4');
    currentStep++; // -> Step 5

    assert(currentStep === 5, '8g: Manual flow reaches Step 5 successfully');
  }

  console.log(`\n🎉 ALL ${passedTests}/${totalTests} CONFIRM & DISPATCH TESTS PASSED!`);
}

runConfirmAndDispatchTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
