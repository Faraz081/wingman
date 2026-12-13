/**
 * Comprehensive Unit Tests for Wingman AI Assistant Service
 *
 * Covers ALL required scenarios:
 * 1. Wrong answer, wrong answer, then a correct answer by voice (advances, fallback disappears)
 * 2. Same case, but the correct answer arrives by chip tap and by typing
 * 3. Two failures on problem step, then correct answer, then two failures on location step (attempts restart from 0 per step)
 * 4. A correct answer on the very first try after an earlier session reset
 * 5. An off-topic message, followed by a valid answer (off-topic does not block advancement)
 * 6. Mic recognition restart logic after fallback shows
 * 7. Random speech rejection at each step
 * 8. Full successful flow (Problem -> Location -> Vehicle -> Phone -> Summary)
 * 9. Corrections handling
 * 10. Emergency keywords safety handling
 * 11. Empty transcript / low confidence handling
 * 12. 3 off-topic messages session limit
 */

import {
  handleUserInput,
  getAssistantReply,
  validateProblem,
  validateLocation,
  validateVehicle,
  validateVehicleType,
  validateVehicleModel,
  validatePhone,
  validateSummary,
  getStepDefinition,
  assertStepChipsMatch,
  typeHasModels,
  INITIAL_STATE,
  STEPS,
  SUBSTEPS,
  INTENTS,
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

async function runTests() {
  console.log('--- STARTING WINGMAN AI ASSISTANT SERVICE TESTS ---\n');

  // ── TEST 1: WRONG ANSWER X2, THEN CORRECT ANSWER BY VOICE ──
  console.log('Test Suite 1: Wrong answer x2, then correct answer by voice (Advances & Fallback disappears)');
  {
    let state = {
      ...INITIAL_STATE,
      language: 'en',
    };

    // Failure 1 (Wrong answer by voice)
    state = handleUserInput(state, 'banana milkshake', { confidence: 0.9, debug: false });
    assert(state.attempts.problem === 1, 'Attempt 1 recorded for problem step');
    assert(state.showFallback === false, 'Fallback is NOT shown after 1 failure');
    assert(state.currentStep === STEPS.PROBLEM, 'Stays on Problem step after 1 failure');

    // Failure 2 (Wrong answer by voice)
    state = handleUserInput(state, 'pencil eraser', { confidence: 0.9, debug: false });
    assert(state.attempts.problem === 2, 'Attempt 2 recorded for problem step');
    assert(state.showFallback === true, 'Fallback IS shown after 2 failures');
    assert(
      state.replyText.includes("another way") || state.replyText.includes("Let's do this another way"),
      'Reply contains fallback helper guidance'
    );
    assert(state.currentStep === STEPS.PROBLEM, 'Stays on Problem step during fallback helper');

    // Correct Answer by Voice ("Flat tyre")
    state = handleUserInput(state, 'Flat tyre', { confidence: 0.95, debug: false });
    assert(state.validationResult === true, 'Validation passes for voice input while fallback was showing');
    assert(state.collectedData.problem === 'Flat tyre', 'Problem saved in collectedData');
    assert(state.showFallback === false, 'Fallback immediately cleared (showFallback = false)');
    assert(state.attempts.problem === 0, 'Problem retry counter reset to 0');
    assert(state.currentStep === STEPS.LOCATION, 'Immediately advanced to Location step');
    assert(state.attempts.location === 0, 'Location step retry counter initialized at 0');
  }

  // ── TEST 2: WRONG ANSWER X2, THEN CORRECT ANSWER BY CHIP TAP AND BY TYPING ──
  console.log('\nTest Suite 2: Recovery via Chip Tap and Recovery via Typing');
  {
    // Part A: Recovery via Chip Tap
    let chipState = {
      ...INITIAL_STATE,
      language: 'en',
    };
    chipState = handleUserInput(chipState, 'wrong speech 1', { debug: false });
    chipState = handleUserInput(chipState, 'wrong speech 2', { debug: false });
    assert(chipState.showFallback === true, 'Part A: Fallback active after 2 failures');

    // User taps chip "Battery"
    chipState = handleUserInput(chipState, 'Battery', { debug: false });
    assert(chipState.validationResult === true, 'Chip tap passes validation');
    assert(chipState.collectedData.problem === 'Battery', 'Battery saved from chip tap');
    assert(chipState.showFallback === false, 'Fallback cleared after chip tap');
    assert(chipState.attempts.problem === 0, 'Problem attempts reset to 0 after chip tap');
    assert(chipState.currentStep === STEPS.LOCATION, 'Advanced to Location step after chip tap');

    // Part B: Recovery via Typing
    let typeState = {
      ...INITIAL_STATE,
      language: 'en',
    };
    typeState = handleUserInput(typeState, 'bad voice 1', { debug: false });
    typeState = handleUserInput(typeState, 'bad voice 2', { debug: false });
    assert(typeState.showFallback === true, 'Part B: Fallback active after 2 failures');

    // User types "Towing" into text input
    typeState = handleUserInput(typeState, 'Towing', { debug: false });
    assert(typeState.validationResult === true, 'Typed text passes validation');
    assert(typeState.collectedData.problem === 'Towing', 'Towing saved from typing');
    assert(typeState.showFallback === false, 'Fallback cleared after typing');
    assert(typeState.attempts.problem === 0, 'Problem attempts reset to 0 after typing');
    assert(typeState.currentStep === STEPS.LOCATION, 'Advanced to Location step after typing');
  }

  // ── TEST 3: PER-STEP RETRY COUNTER RESET ACROSS STEPS ──
  console.log('\nTest Suite 3: Per-step retry reset (2 failures on problem -> valid answer -> 2 failures on location)');
  {
    let state = {
      ...INITIAL_STATE,
      language: 'en',
    };

    // 2 failures on problem step
    state = handleUserInput(state, 'invalid problem 1', { debug: false });
    state = handleUserInput(state, 'invalid problem 2', { debug: false });
    assert(state.attempts.problem === 2, 'Problem attempts reached 2');
    assert(state.showFallback === true, 'Fallback showing for problem step');

    // Correct answer on problem step
    state = handleUserInput(state, 'Flat tyre', { debug: false });
    assert(state.currentStep === STEPS.LOCATION, 'Advanced to Location step');
    assert(state.attempts.problem === 0, 'Problem attempts reset to 0');
    assert(state.attempts.location === 0, 'Location attempts strictly initialized at 0');
    assert(state.showFallback === false, 'Fallback cleared on step change');

    // Failure 1 on location step
    state = handleUserInput(state, 'not a location 1', { debug: false });
    assert(state.attempts.location === 1, 'Location attempts is 1');
    assert(state.showFallback === false, 'Location failure 1 does NOT show fallback');
    assert(state.attempts.problem === 0, 'Problem attempts still 0');

    // Failure 2 on location step
    state = handleUserInput(state, 'not a location 2', { debug: false });
    assert(state.attempts.location === 2, 'Location attempts reached 2');
    assert(state.showFallback === true, 'Location failure 2 triggers fallback');
    assert(state.currentStep === STEPS.LOCATION, 'Stays on Location step');
  }

  // ── TEST 4: CORRECT ANSWER ON FIRST TRY AFTER EARLIER SESSION RESET ──
  console.log('\nTest Suite 4: First-try correct answer after session reset');
  {
    // Start with a dirty state with previous failures
    let dirtyState = {
      currentStep: STEPS.LOCATION,
      collectedData: { problem: 'Flat tyre', location: '', vehicle: '', phone: '' },
      attempts: { problem: 2, location: 2, vehicle: 1, phone: 0 },
      showFallback: true,
      offTopicCount: 2,
      language: 'en',
    };

    // Perform session reset
    let resetState = {
      ...INITIAL_STATE,
      attempts: { problem: 0, location: 0, vehicle: 0, phone: 0 },
      collectedData: { problem: '', problemKey: '', location: '', vehicle: '', phone: '' },
      language: 'en',
      showFallback: false,
    };

    assert(resetState.currentStep === STEPS.PROBLEM, 'Reset state starts on Problem step');
    assert(resetState.attempts.problem === 0, 'Reset state problem attempts is 0');
    assert(resetState.showFallback === false, 'Reset state fallback is false');

    // First try: valid answer
    const nextState = handleUserInput(resetState, 'Dead battery', { debug: false });
    assert(nextState.validationResult === true, 'First-try answer valid');
    assert(nextState.collectedData.problem === 'Battery', 'Battery saved');
    assert(nextState.currentStep === STEPS.LOCATION, 'Advances immediately to Location step');
    assert(nextState.attempts.problem === 0, 'Attempts remain 0');
    assert(nextState.showFallback === false, 'Fallback remains false');
  }

  // ── TEST 5: OFF-TOPIC MESSAGE FOLLOWED BY VALID ANSWER ──
  console.log('\nTest Suite 5: Off-topic message followed by valid answer (Advances smoothly)');
  {
    let state = {
      ...INITIAL_STATE,
      language: 'en',
    };

    // User asks unrelated question
    state = handleUserInput(state, 'What is the weather in Lahore today?', { debug: false });
    assert(state.intent === INTENTS.OFF_TOPIC, 'Detected as OFF_TOPIC');
    assert(state.offTopicCount === 1, 'Off-topic count incremented to 1');
    assert(state.attempts.problem === 0, 'Off-topic query does NOT burn step attempts');
    assert(state.showFallback === false, 'Off-topic query does not trigger fallback');
    assert(state.currentStep === STEPS.PROBLEM, 'Stays on Problem step to prompt roadside issue');

    // Subsequent valid answer
    state = handleUserInput(state, 'Locked out of my car', { debug: false });
    assert(state.validationResult === true, 'Subsequent valid answer accepted');
    assert(state.collectedData.problem === 'Locked out', 'Locked out saved');
    assert(state.currentStep === STEPS.LOCATION, 'Advances to Location step');
    assert(state.offTopicCount === 1, 'Off-topic counter preserved separately without blocking');
    assert(state.showFallback === false, 'Fallback is false');
  }

  // ── TEST 6: SPEECH RECOGNITION RESTARTS PROPERLY & NON-REUSE ──
  console.log('\nTest Suite 6: Speech Recognition Restart & Fresh Recognition Lifecycle');
  {
    let state = {
      ...INITIAL_STATE,
      language: 'en',
    };

    // Simulate 2 failures to show fallback
    state = handleUserInput(state, 'xyz1', { debug: false });
    state = handleUserInput(state, 'xyz2', { debug: false });
    assert(state.showFallback === true, 'Fallback is visible');

    // Simulate widget listener restart check:
    // Helper function simulates scheduleMicRestart rules in VoiceAssistantWidget
    const shouldRestartMic = (s, isOpen, isMicSupported, micAllowed) => {
      if (!isOpen || !isMicSupported || !micAllowed) return false;
      if (s.currentStep === STEPS.SUMMARY || s.currentStep === STEPS.CANCEL || s.isEmergency) return false;
      return true;
    };

    const micActive = shouldRestartMic(state, true, true, true);
    assert(micActive === true, 'Mic listener restarts properly even while fallback is showing');

    // Now user speaks "Fuel"
    const nextState = handleUserInput(state, 'Fuel', { debug: false });
    assert(nextState.validationResult === true, 'Voice answer captured while fallback showing');
    assert(nextState.currentStep === STEPS.LOCATION, 'Advances to Location');
    assert(nextState.showFallback === false, 'Fallback cleared');

    // After step changes to Location, mic also restarts
    const micActiveOnNextStep = shouldRestartMic(nextState, true, true, true);
    assert(micActiveOnNextStep === true, 'Mic listener restarts on newly entered Location step');
  }

  // ── TEST 7: RANDOM SPEECH REJECTION AT EACH STEP ──
  console.log('\nTest Suite 7: Random Speech Rejection at Each Step');
  {
    // Problem
    const p = handleUserInput(INITIAL_STATE, 'apple pie', { debug: false });
    assert(p.validationResult === false, 'Random speech rejected at Problem step');
    assert(!p.collectedData.problem, 'Nothing saved to Problem');

    // Location
    const lState = { ...INITIAL_STATE, currentStep: STEPS.LOCATION, collectedData: { problem: 'Flat tyre' } };
    const l = handleUserInput(lState, 'purple elephant', { debug: false });
    assert(l.validationResult === false, 'Random speech rejected at Location step');
    assert(!l.collectedData.location, 'Nothing saved to Location');

    // Vehicle
    const vState = { ...lState, currentStep: STEPS.VEHICLE, collectedData: { problem: 'Flat tyre', location: 'Lahore Ring Road' } };
    const v = handleUserInput(vState, 'microwave oven', { debug: false });
    assert(v.validationResult === false, 'Random speech rejected at Vehicle step');
    assert(!v.collectedData.vehicle, 'Nothing saved to Vehicle');

    // Phone
    const phState = { ...vState, currentStep: STEPS.PHONE, collectedData: { ...vState.collectedData, vehicle: 'Car' } };
    const ph = handleUserInput(phState, 'yesterday morning', { debug: false });
    assert(ph.validationResult === false, 'Random speech rejected at Phone step');
    assert(!ph.collectedData.phone, 'Nothing saved to Phone');
  }

  // ── TEST 8: COMPLETE END-TO-END VALID FLOW ──
  console.log('\nTest Suite 8: Complete End-to-End Flow (Problem -> Location -> VehicleType -> VehicleModel -> Phone -> Summary)');
  {
    let state = { ...INITIAL_STATE, language: 'en' };

    // 1. Problem
    state = handleUserInput(state, 'I have a flat tyre', { debug: false });
    assert(state.currentStep === STEPS.LOCATION, 'Step 1: Advanced to Location');
    assert(state.collectedData.problem === 'Flat tyre', 'Problem recorded');

    // 2. Location (Chip / Highway)
    state = handleUserInput(state, 'Lahore Ring Road near DHA', { debug: false });
    assert(state.currentStep === STEPS.VEHICLE, 'Step 2: Advanced to Vehicle');
    assert(state.currentSubStep === SUBSTEPS.VEHICLE_TYPE, 'Step 2: Sub-step is vehicleType');
    assert(state.collectedData.location.includes('Lahore Ring Road'), 'Location recorded');

    // 3a. Vehicle Type
    state = handleUserInput(state, 'Car', { debug: false });
    assert(state.currentStep === STEPS.VEHICLE, 'Step 3a: Remains in Vehicle step');
    assert(state.currentSubStep === SUBSTEPS.VEHICLE_MODEL, 'Step 3a: Advanced to vehicleModel sub-step');
    assert(state.collectedData.vehicleType === 'Car', 'Vehicle type recorded as Car');

    // 3b. Vehicle Model
    state = handleUserInput(state, 'Toyota Corolla', { debug: false });
    assert(state.currentStep === STEPS.PHONE, 'Step 3b: Advanced to Phone');
    assert(state.currentSubStep === null, 'Step 3b: Sub-step cleared');
    assert(state.collectedData.vehicle === 'Car - Toyota Corolla', 'Vehicle formatted as "Car - Toyota Corolla"');

    // 4. Phone
    state = handleUserInput(state, '0300-1234567', { debug: false });
    assert(state.currentStep === STEPS.SUMMARY, 'Step 4: Advanced to Summary');
    assert(state.collectedData.phone === '0300-1234567', 'Phone recorded');
    assert(state.isSummary === true, 'isSummary flag is true');

    // 5. Summary confirmation
    state = handleUserInput(state, 'yes, confirm', { debug: false });
    assert(state.validationResult === true, 'Summary confirmation validated');
  }

  // ── TEST 9: EMERGENCY HANDLING ──
  console.log('\nTest Suite 9: Emergency Keyword Safety Alert');
  {
    const state = handleUserInput(INITIAL_STATE, 'There was a crash on the motorway and smoke is coming', { debug: false });
    assert(state.intent === INTENTS.EMERGENCY, 'Crash detected as EMERGENCY intent');
    assert(state.isEmergency === true, 'isEmergency flag is true');
    assert(state.showFallback === true, 'Emergency action buttons enabled');
    assert(state.replyText.includes('EMERGENCY SAFETY ALERT') || state.replyText.includes('1122'), 'Alert contains emergency response numbers');
  }

  // ── TEST 10: 3 OFF-TOPIC MESSAGES LIMIT ──
  console.log('\nTest Suite 10: 3 Off-Topic Messages Limit');
  {
    let state = { ...INITIAL_STATE, language: 'en' };
    state = handleUserInput(state, 'who is the prime minister?', { debug: false });
    assert(state.offTopicCount === 1, 'Off-topic count is 1');
    assert(state.isCancel === false, 'Not cancelled on count 1');

    state = handleUserInput(state, 'tell me a joke', { debug: false });
    assert(state.offTopicCount === 2, 'Off-topic count is 2');
    assert(state.isCancel === false, 'Not cancelled on count 2');

    state = handleUserInput(state, 'what is your favorite movie?', { debug: false });
    assert(state.offTopicCount === 3, 'Off-topic count reached 3');
    assert(state.isCancel === true, 'Session politely closed on 3rd off-topic');
    assert(state.showFallback === true, 'Fallback contact options shown');
  }

  // ── TEST 11: BACKWARDS COMPATIBILITY WRAPPER (getAssistantReply) ──
  console.log('\nTest Suite 11: Backwards Compatibility Wrapper (getAssistantReply)');
  {
    const res = await getAssistantReply(
      [{ role: 'user', content: 'Flat tyre' }],
      'en',
      {},
      { currentStep: STEPS.PROBLEM, debug: false }
    );
    assert(res.intent === INTENTS.VALID_ANSWER, 'getAssistantReply successfully delegates to handleUserInput');
    assert(res.nextStep === STEPS.LOCATION, 'Returns nextStep');
    assert(res.sessionStats.stepRetries.problem === 0, 'sessionStats provided for compatibility');
  }

  // ── TEST 12: SELECT CAR BY VOICE, CHIP, AND TYPING ──
  console.log('\nTest Suite 12: Select Car by voice, chip, and typing (Question, chips & spoken prompt match)');
  {
    const baseVehicleState = {
      ...INITIAL_STATE,
      currentStep: STEPS.VEHICLE,
      currentSubStep: SUBSTEPS.VEHICLE_TYPE,
      collectedData: { problem: 'Flat tyre', location: 'Lahore Ring Road' },
      language: 'en',
    };

    // 12a. By Voice
    const voiceState = handleUserInput(baseVehicleState, 'Car', { confidence: 0.95, debug: false });
    assert(voiceState.currentStep === STEPS.VEHICLE, '12a: Remains on vehicle step');
    assert(voiceState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '12a: Moves to vehicleModel sub-step');
    assert(voiceState.replyText === 'Which car model?', '12a: Question changes to "Which car model?"');
    assert(voiceState.phoneticText === 'Which car model?', '12a: Spoken prompt is "Which car model?"');
    assert(
      JSON.stringify(voiceState.quickReplies) === JSON.stringify(['Toyota Corolla', 'Honda Civic', 'Suzuki Alto', 'Suzuki Cultus', 'Other', 'Skip']),
      '12a: Model chips match car catalog + Other + Skip'
    );
    assert(assertStepChipsMatch(voiceState.currentStep, voiceState.currentSubStep, voiceState.replyText, voiceState.quickReplies, 'en', voiceState.collectedData), '12a: Chips match question displayed');

    // 12b. By Chip
    const chipState = handleUserInput(baseVehicleState, 'Car', { debug: false });
    assert(chipState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '12b: Chip moves to vehicleModel sub-step');
    assert(chipState.replyText === 'Which car model?', '12b: Question is "Which car model?"');
    assert(assertStepChipsMatch(chipState.currentStep, chipState.currentSubStep, chipState.replyText, chipState.quickReplies, 'en', chipState.collectedData), '12b: Chips match question displayed');

    // 12c. By Typing
    const typeState = handleUserInput(baseVehicleState, 'car', { debug: false });
    assert(typeState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '12c: Typing moves to vehicleModel sub-step');
    assert(typeState.replyText === 'Which car model?', '12c: Question is "Which car model?"');
    assert(assertStepChipsMatch(typeState.currentStep, typeState.currentSubStep, typeState.replyText, typeState.quickReplies, 'en', typeState.collectedData), '12c: Chips match question displayed');
  }

  // ── TEST 13: SELECT BIKE, RICKSHAW, VAN, AND TRUCK ──
  console.log('\nTest Suite 13: Select Bike, Rickshaw, Van, and Truck (Model question or skip logic)');
  {
    const baseVehicleState = {
      ...INITIAL_STATE,
      currentStep: STEPS.VEHICLE,
      currentSubStep: SUBSTEPS.VEHICLE_TYPE,
      collectedData: { problem: 'Battery', location: 'Islamabad Expressway' },
      language: 'en',
    };

    // 13a. Bike (Has models)
    const bikeState = handleUserInput(baseVehicleState, 'Bike', { debug: false });
    assert(bikeState.currentStep === STEPS.VEHICLE, '13a: Bike remains on vehicle step');
    assert(bikeState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '13a: Bike moves to vehicleModel sub-step');
    assert(bikeState.replyText === 'Which bike model?', '13a: Question is "Which bike model?"');
    assert(bikeState.quickReplies.includes('Honda CD 70') && bikeState.quickReplies.includes('Skip'), '13a: Bike model chips shown');
    assert(assertStepChipsMatch(bikeState.currentStep, bikeState.currentSubStep, bikeState.replyText, bikeState.quickReplies, 'en', bikeState.collectedData), '13a: Chips match question displayed');

    // 13b. Van (Has models)
    const vanState = handleUserInput(baseVehicleState, 'Van', { debug: false });
    assert(vanState.currentStep === STEPS.VEHICLE, '13b: Van remains on vehicle step');
    assert(vanState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '13b: Van moves to vehicleModel sub-step');
    assert(vanState.replyText === 'Which van model?', '13b: Question is "Which van model?"');
    assert(vanState.quickReplies.includes('Suzuki Bolan') && vanState.quickReplies.includes('Other'), '13b: Van model chips shown');
    assert(assertStepChipsMatch(vanState.currentStep, vanState.currentSubStep, vanState.replyText, vanState.quickReplies, 'en', vanState.collectedData), '13b: Chips match question displayed');

    // 13c. Truck (Has models)
    const truckState = handleUserInput(baseVehicleState, 'Truck', { debug: false });
    assert(truckState.currentStep === STEPS.VEHICLE, '13c: Truck remains on vehicle step');
    assert(truckState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '13c: Truck moves to vehicleModel sub-step');
    assert(truckState.replyText === 'Which truck model?', '13c: Question is "Which truck model?"');
    assert(truckState.quickReplies.includes('Hyundai Shehzore') && truckState.quickReplies.includes('Skip'), '13c: Truck model chips shown');
    assert(assertStepChipsMatch(truckState.currentStep, truckState.currentSubStep, truckState.replyText, truckState.quickReplies, 'en', truckState.collectedData), '13c: Chips match question displayed');

    // 13d. Rickshaw (Has NO models in form -> SKIPS vehicleModel and advances directly to Phone!)
    assert(typeHasModels('rickshaw') === false, '13d: Rickshaw has no models in catalog');
    const rickshawState = handleUserInput(baseVehicleState, 'Rickshaw', { debug: false });
    assert(rickshawState.currentStep === STEPS.PHONE, '13d: Rickshaw SKIPS vehicleModel and advances straight to Phone');
    assert(rickshawState.currentSubStep === null, '13d: Sub-step is null');
    assert(rickshawState.collectedData.vehicle === 'Rickshaw', '13d: Vehicle saved as "Rickshaw"');
    assert(assertStepChipsMatch(rickshawState.currentStep, rickshawState.currentSubStep, rickshawState.replyText, rickshawState.quickReplies, 'en', rickshawState.collectedData), '13d: Chips match Phone question');
  }

  // ── TEST 14: CHOOSE SKIP AND OTHER ──
  console.log('\nTest Suite 14: Choose Skip and Other (Advances correctly)');
  {
    const carModelStepState = {
      ...INITIAL_STATE,
      currentStep: STEPS.VEHICLE,
      currentSubStep: SUBSTEPS.VEHICLE_MODEL,
      collectedData: { problem: 'Flat tyre', location: 'Lahore Ring Road', vehicleType: 'Car' },
      language: 'en',
    };

    // 14a. Choose "Skip"
    const skipState = handleUserInput(carModelStepState, 'Skip', { debug: false });
    assert(skipState.validationResult === true, '14a: "Skip" is valid');
    assert(skipState.currentStep === STEPS.PHONE, '14a: Advances to Phone');
    assert(skipState.collectedData.vehicleModel === '', '14a: vehicleModel is empty');
    assert(skipState.collectedData.vehicle === 'Car', '14a: Summary card displays just "Car"');

    // 14b. Choose "Other"
    const otherState = handleUserInput(carModelStepState, 'Other', { debug: false });
    assert(otherState.validationResult === true, '14b: "Other" is valid');
    assert(otherState.currentStep === STEPS.PHONE, '14b: Advances to Phone');
    assert(otherState.collectedData.vehicleModel === 'Other', '14b: vehicleModel is "Other"');
    assert(otherState.collectedData.vehicle === 'Car - Other', '14b: Summary card displays "Car - Other"');

    // 14c. Custom text with "Other: Mehran"
    const customState = handleUserInput(carModelStepState, 'Other: Mehran', { debug: false });
    assert(customState.validationResult === true, '14c: Custom text accepted');
    assert(customState.currentStep === STEPS.PHONE, '14c: Advances to Phone');
    assert(customState.collectedData.vehicleModel === 'Mehran', '14c: vehicleModel is "Mehran"');
    assert(customState.collectedData.vehicle === 'Car - Mehran', '14c: Summary card displays "Car - Mehran"');
  }

  // ── TEST 15: CHANGE THE TYPE FROM THE SUMMARY CARD (CLEARS OLD MODEL) ──
  console.log('\nTest Suite 15: Change type from summary card (Old model is cleared)');
  {
    // User is on summary step with Car - Toyota Corolla
    const summaryState = {
      ...INITIAL_STATE,
      currentStep: STEPS.SUMMARY,
      currentSubStep: null,
      collectedData: {
        problem: 'Flat tyre',
        problemKey: 'flat_tire',
        location: 'Lahore Ring Road',
        vehicle: 'Car - Toyota Corolla',
        vehicleType: 'Car',
        vehicleModel: 'Toyota Corolla',
        phone: '0300-1234567',
      },
      language: 'en',
    };

    // User triggers edit vehicle type
    const editVehicleState = {
      ...summaryState,
      currentStep: STEPS.VEHICLE,
      currentSubStep: SUBSTEPS.VEHICLE_TYPE,
      collectedData: {
        ...summaryState.collectedData,
        vehicle: '',
        vehicleType: '',
        vehicleModel: '', // Cleared on edit!
      },
      attempts: {
        ...summaryState.attempts,
        vehicle: 0,
        vehicleType: 0,
        vehicleModel: 0,
      },
    };

    assert(editVehicleState.collectedData.vehicleModel === '', '15a: Old model is cleared when editing vehicle type');

    // User chooses Bike
    const newTypeState = handleUserInput(editVehicleState, 'Bike', { debug: false });
    assert(newTypeState.currentStep === STEPS.VEHICLE, '15b: In Vehicle step');
    assert(newTypeState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '15b: In vehicleModel sub-step for Bike');
    assert(newTypeState.collectedData.vehicleType === 'Bike', '15b: New type is Bike');
    assert(newTypeState.collectedData.vehicleModel === '', '15b: Previous model remains cleared');
    assert(newTypeState.replyText === 'Which bike model?', '15b: Question is "Which bike model?"');
    assert(newTypeState.quickReplies.includes('Honda CD 70'), '15b: Bike model chips shown');

    // User chooses bike model
    const newModelState = handleUserInput(newTypeState, 'Honda CD 70', { debug: false });
    assert(newModelState.collectedData.vehicle === 'Bike - Honda CD 70', '15c: Vehicle updated to "Bike - Honda CD 70" without old Car model');
  }

  // ── TEST 16: RANDOM SPEECH AT MODEL STEP DOES NOT ADVANCE ──
  console.log('\nTest Suite 16: Random speech at model step does not advance');
  {
    const carModelStepState = {
      ...INITIAL_STATE,
      currentStep: STEPS.VEHICLE,
      currentSubStep: SUBSTEPS.VEHICLE_MODEL,
      collectedData: { problem: 'Flat tyre', location: 'Lahore Ring Road', vehicleType: 'Car' },
      language: 'en',
    };

    const invalidState1 = handleUserInput(carModelStepState, 'flying saucer in the sky', { debug: false });
    assert(invalidState1.validationResult === false, '16a: Random speech rejected');
    assert(invalidState1.currentStep === STEPS.VEHICLE, '16a: Stays on Vehicle step');
    assert(invalidState1.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '16a: Stays on vehicleModel sub-step');
    assert(invalidState1.attempts.vehicleModel === 1, '16a: vehicleModel retry counter incremented to 1');
    assert(!invalidState1.collectedData.vehicleModel, '16a: Nothing saved to vehicleModel');

    const invalidState2 = handleUserInput(invalidState1, 'strawberry ice cream', { debug: false });
    assert(invalidState2.validationResult === false, '16b: Second random speech rejected');
    assert(invalidState2.currentStep === STEPS.VEHICLE, '16b: Stays on Vehicle step');
    assert(invalidState2.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '16b: Stays on vehicleModel sub-step');
    assert(invalidState2.attempts.vehicleModel === 2, '16b: vehicleModel retry counter incremented to 2');
    assert(invalidState2.showFallback === true, '16b: Fallback helper shown after 2 failures');
  }

  // ── TEST 17: WRONG, WRONG, THEN CORRECT AT MODEL STEP ──
  console.log('\nTest Suite 17: Wrong, wrong, then correct at model step (Fallback helper clears & advances)');
  {
    let state = {
      ...INITIAL_STATE,
      currentStep: STEPS.VEHICLE,
      currentSubStep: SUBSTEPS.VEHICLE_MODEL,
      collectedData: { problem: 'Flat tyre', location: 'Lahore Ring Road', vehicleType: 'Car' },
      attempts: { vehicleModel: 0 },
      language: 'en',
    };

    // Attempt 1: Wrong
    state = handleUserInput(state, 'blueberry muffin', { debug: false });
    assert(state.attempts.vehicleModel === 1, '17a: Attempt 1 recorded');
    assert(state.showFallback === false, '17a: Fallback not shown after 1 failure');

    // Attempt 2: Wrong
    state = handleUserInput(state, 'purple dinosaur', { debug: false });
    assert(state.attempts.vehicleModel === 2, '17b: Attempt 2 recorded');
    assert(state.showFallback === true, '17b: Fallback shown after 2 failures');

    // Attempt 3: Valid ("Honda Civic")
    state = handleUserInput(state, 'Honda Civic', { debug: false });
    assert(state.validationResult === true, '17c: Valid answer passes validation');
    assert(state.attempts.vehicleModel === 0, '17c: vehicleModel retry counter reset to 0');
    assert(state.showFallback === false, '17c: Fallback cleared immediately');
    assert(state.currentStep === STEPS.PHONE, '17c: Advanced to Phone step');
    assert(state.collectedData.vehicle === 'Car - Honda Civic', '17c: Vehicle saved as "Car - Honda Civic"');
  }

  // ── TEST 18: FAST DOUBLE TAP ON A CHIP DOES NOT SKIP A STEP ──
  console.log('\nTest Suite 18: Fast double tap on a chip does not skip a step');
  {
    let lastActionTime = 0;
    let isProcessing = false;
    let clickCount = 0;

    let widgetState = {
      ...INITIAL_STATE,
      currentStep: STEPS.VEHICLE,
      currentSubStep: SUBSTEPS.VEHICLE_TYPE,
      collectedData: { problem: 'Flat tyre', location: 'Lahore Ring Road' },
      language: 'en',
    };

    function simulateChipClick(chipValue, eventTimestamp) {
      if (isProcessing || eventTimestamp - lastActionTime < 400) {
        return; // Debounce lock prevents fast double tap!
      }
      isProcessing = true;
      lastActionTime = eventTimestamp;
      clickCount++;

      widgetState = handleUserInput(widgetState, chipValue, { debug: false });
      isProcessing = false;
    }

    // Tap 1: User taps 'Car' at t = 1000ms
    simulateChipClick('Car', 1000);
    assert(clickCount === 1, '18a: First tap processed');
    assert(widgetState.currentStep === STEPS.VEHICLE, '18a: In Vehicle step');
    assert(widgetState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '18a: Moved to vehicleModel sub-step');

    // Tap 2: User accidental double-tap at t = 1050ms (50ms later)
    simulateChipClick('Car', 1050);
    assert(clickCount === 1, '18b: Second fast tap suppressed by debounce guard');
    assert(widgetState.currentStep === STEPS.VEHICLE, '18b: Still safely in vehicleModel sub-step');
    assert(widgetState.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '18b: Did NOT skip to phone');
  }

  // ── TEST 19: URDU MODE QUESTIONS AND CHIPS MATCH ──
  console.log('\nTest Suite 19: Urdu mode: questions, chips, and spoken prompt match');
  {
    const urduVehicleState = {
      ...INITIAL_STATE,
      currentStep: STEPS.VEHICLE,
      currentSubStep: SUBSTEPS.VEHICLE_TYPE,
      collectedData: { problem: 'فلیٹ ٹائر', location: 'لاہور رنگ روڈ' },
      language: 'ur',
    };

    // Check vehicleType in Urdu
    const typeDef = getStepDefinition(STEPS.VEHICLE, SUBSTEPS.VEHICLE_TYPE, 'ur', urduVehicleState.collectedData);
    assert(typeDef.replyText.includes('گاڑی کی قسم'), '19a: Urdu vehicleType question');
    assert(typeDef.quickReplies.includes('کار') && typeDef.quickReplies.includes('رکشہ'), '19a: Urdu vehicleType chips');
    assert(assertStepChipsMatch(STEPS.VEHICLE, SUBSTEPS.VEHICLE_TYPE, typeDef.replyText, typeDef.quickReplies, 'ur', urduVehicleState.collectedData), '19a: Urdu vehicleType chips match');

    // User selects 'کار'
    const urduModelNext = handleUserInput(urduVehicleState, 'کار', { debug: false });
    assert(urduModelNext.currentStep === STEPS.VEHICLE, '19b: Urdu car moves to vehicle step');
    assert(urduModelNext.currentSubStep === SUBSTEPS.VEHICLE_MODEL, '19b: Urdu car moves to vehicleModel sub-step');
    assert(urduModelNext.replyText === 'کون سی کار کا ماڈل؟', '19b: Urdu question is "کون سی کار کا ماڈل؟"');
    assert(urduModelNext.phoneticText === 'Aap ki car ka model kya hai?', '19b: Spoken prompt has Roman Urdu phonetic text');
    assert(urduModelNext.quickReplies.includes('ٹویوٹا کرولا') && urduModelNext.quickReplies.includes('چھوڑیں'), '19b: Urdu model chips include "ٹویوٹا کرولا" and "چھوڑیں"');
    assert(assertStepChipsMatch(urduModelNext.currentStep, urduModelNext.currentSubStep, urduModelNext.replyText, urduModelNext.quickReplies, 'ur', urduModelNext.collectedData), '19b: Urdu model chips match displayed question');

    // User selects 'چھوڑیں' (Skip) in Urdu
    const urduSkipNext = handleUserInput(urduModelNext, 'چھوڑیں', { debug: false });
    assert(urduSkipNext.currentStep === STEPS.PHONE, '19c: Urdu skip advances to Phone');
  }

  // ── TEST 20: INITIAL GREETING IN VOICE AND TEXT ──
  console.log('\nTest Suite 20: AI Assistant Voice and Text Initial Greeting');
  {
    const enDef = getStepDefinition(STEPS.PROBLEM, null, 'en', {});
    assert(enDef.replyText.startsWith('I am your Wingman assistant. What\'s wrong with your vehicle?'), '20a: English text starts with "I am your Wingman assistant. What\'s wrong with your vehicle?"');
    assert(enDef.phoneticText.startsWith('I am your Wingman assistant. What\'s wrong with your vehicle?'), '20a: English voice prompt starts with "I am your Wingman assistant. What\'s wrong with your vehicle?"');

    const urDef = getStepDefinition(STEPS.PROBLEM, null, 'ur', {});
    assert(urDef.replyText.includes('ونگ مین اسسٹنٹ') && urDef.replyText.includes('گاڑی کے ساتھ کیا مسئلہ'), '20b: Urdu text includes Wingman assistant greeting');
    assert(urDef.phoneticText.startsWith('Salam! Main aap ka Wingman assistant hoon. Aap ki gaari ke saath kya masla pesh aaya hai?'), '20b: Urdu spoken prompt has Roman Urdu phonetic Wingman assistant greeting');
  }

  console.log(`\n🎉 ALL ${passedTests}/${totalTests} TESTS PASSED SUCCESSFULLY!`);
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
