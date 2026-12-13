/**
 * Wingman AI Voice Assistant Service
 *
 * Implements a strict State Machine with a unified reducer (`handleUserInput`)
 * for Roadside Assistance requests.
 *
 * STEPS:
 * 1. problem: Flat tyre, Battery, Towing, Fuel, Locked out, Engine problem, Other
 * 2. location: GPS coordinates or verified Pakistani cities/highways/localities
 * 3. vehicle: car, bike, rickshaw, van, truck, bus (+ optional make/model)
 * 4. phone: Pakistan mobile number format (03XX-XXXXXXX or +92 3XX XXXXXXX)
 * 5. summary: complete review card with editable fields & explicit confirm
 *
 * CORE RULES:
 * - Fallback is a helper, not a lock. While it is showing, voice input, chip taps,
 *   and typed text are processed and validated normally.
 * - Validation runs against the CURRENT step BEFORE any fallback or failure logic.
 * - When any answer passes validation: value is saved, fallback is cleared
 *   (showFallback = false), attempts[currentStep] resets to 0, and advances to nextStep.
 * - Retry counters are stored strictly per-step (attempts[stepName]).
 * - Fallback appears ONLY when attempts[currentStep] >= 2 AND the latest answer failed.
 * - Off-topic counter is completely separate from step retries.
 * - Synchronous atomic state transitions via handleUserInput(currentState, input).
 */

export const STEPS = {
  PROBLEM: 'problem',
  LOCATION: 'location',
  VEHICLE: 'vehicle',
  PHONE: 'phone',
  SUMMARY: 'summary',
  EMERGENCY: 'emergency',
  CANCEL: 'cancel',
};

export const SUBSTEPS = {
  VEHICLE_TYPE: 'vehicleType',
  VEHICLE_MODEL: 'vehicleModel',
};

// Aliases for compatibility
export const VEHICLE_SUBSTEPS = SUBSTEPS;

export const INTENTS = {
  VALID_ANSWER: 'valid_answer',
  UNCLEAR: 'unclear',
  OFF_TOPIC: 'off_topic',
  QUESTION: 'question',
  WRONG_ANSWER_TYPE: 'wrong_answer_type',
  CORRECTION: 'correction',
  EMERGENCY: 'emergency',
  CANCEL_OR_HUMAN: 'cancel_or_human',
};

export const PLACEHOLDERS = {
  PHONE: '[0300-WINGMAN]',
  EMERGENCY_PHONE: '[1122 Rescue / 911 / 130 Motorway Police]',
  WHATSAPP_NUMBER: '[+92-300-WINGMAN]',
  PRICING_RANGE_EN: '[PKR 1,500 – 3,500 typical]',
  PRICING_RANGE_UR: '[1,500 تا 3,500 روپے تخمینہ]',
  COVERAGE_AREAS_EN: '[Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad & Motorways]',
  COVERAGE_AREAS_UR: '[لاہور، کراچی، اسلام آباد، راولپنڈی، فیصل آباد اور موٹرویز]',
};

export const INITIAL_STATE = {
  currentStep: STEPS.PROBLEM,
  currentSubStep: null,
  collectedData: {
    problem: '',
    problemKey: '',
    location: '',
    vehicle: '',
    vehicleType: '',
    vehicleModel: '',
    phone: '',
  },
  attempts: {
    problem: 0,
    location: 0,
    vehicle: 0,
    vehicleType: 0,
    vehicleModel: 0,
    phone: 0,
  },
  showFallback: false,
  fallbackType: null,
  offTopicCount: 0,
  language: 'en',
  quickReplies: ['Flat tyre', 'Battery', 'Towing', 'Fuel', 'Locked out', 'Engine problem'],
};

// Emergency keywords
export const EMERGENCY_KEYWORDS = [
  'accident',
  'crash',
  'collision',
  'injury',
  'injured',
  'hurt',
  'fire',
  'smoke',
  'flame',
  'blood',
  'bleeding',
  'ambulance',
  'hospital',
  'police',
  'danger',
  'flipped',
  'overturn',
  'highway crash',
  // Urdu keywords
  'حادثہ',
  'ٹکر',
  'زخمی',
  'چوٹ',
  'آگ',
  'دھواں',
  'خون',
  'ایمبولینس',
  'ہسپتال',
  'پولیس',
  'خطرہ',
];

// Cancel or Human keywords
export const CANCEL_KEYWORDS = [
  'stop',
  'cancel',
  'talk to a person',
  'talk to human',
  'talk to agent',
  'human agent',
  'representative',
  'speak to human',
  'speak with human',
  'human',
  'agent',
  'operator',
  'call someone',
  'connect me',
  'روکو',
  'منسوخ',
  'بند کرو',
  'انسان سے بات',
  'نمائندے سے بات',
  'کال کرو',
  'آپریٹر',
];

// Problem definitions & synonyms
export const CANONICAL_PROBLEMS = [
  {
    key: 'flat_tire',
    canonicalEn: 'Flat tyre',
    canonicalUr: 'فلیٹ ٹائر',
    synonyms: ['tire', 'tyre', 'puncture', 'burst', 'blowout', 'flat', 'wheel', 'ٹائر', 'پنکچر', 'ہوا نکل گئی', 'ٹائر پھٹ گیا'],
  },
  {
    key: 'battery',
    canonicalEn: 'Battery',
    canonicalUr: 'بیٹری',
    synonyms: [
      'battery',
      'jumpstart',
      'jump start',
      'dead battery',
      'starter',
      "won't start",
      'wont start',
      'car not starting',
      'dead',
      'بیٹری',
      'جمپ سٹارٹ',
      'سٹارٹ نہیں ہو رہی',
      'گاڑی بند',
      'بیٹری ڈیڈ',
    ],
  },
  {
    key: 'towing',
    canonicalEn: 'Towing',
    canonicalUr: 'ٹوئنگ',
    synonyms: ['tow', 'towing', 'flatbed', 'pull', 'truck', 'breakdown', 'recover', 'recovery', 'ٹو', 'ٹوئنگ', 'ٹوئنگ چاہیے', 'کھینچنا'],
  },
  {
    key: 'fuel',
    canonicalEn: 'Fuel',
    canonicalUr: 'فیول',
    synonyms: ['fuel', 'petrol', 'diesel', 'gas', 'empty tank', 'gasoline', 'out of fuel', 'پٹرول', 'ڈیزل', 'فیول', 'تیل ختم', 'فیول ختم'],
  },
  {
    key: 'lockout',
    canonicalEn: 'Locked out',
    canonicalUr: 'گاڑی لاک',
    synonyms: ['lock', 'locked', 'key', 'keys', 'lockout', 'locksmith', 'locked out', 'keys inside', 'چابی', 'لاک', 'چابی اندر', 'گاڑی بند/لاک'],
  },
  {
    key: 'engine',
    canonicalEn: 'Engine problem',
    canonicalUr: 'انجن کی خرابی',
    synonyms: ['engine', 'overheat', 'overheating', 'radiator', 'steam', 'noise', 'mechanical', 'انجن', 'اوور ہیٹ', 'انجن کی خرابی'],
  },
  {
    key: 'other',
    canonicalEn: 'Other',
    canonicalUr: 'دیگر مسئلہ',
    synonyms: ['other', 'something else', 'different', 'دوسرا', 'دیگر', 'کوئی اور مسئلہ'],
  },
];

// Recognized Pakistani Cities
export const PAKISTAN_CITIES = [
  'lahore',
  'karachi',
  'islamabad',
  'rawalpindi',
  'faisalabad',
  'multan',
  'peshawar',
  'quetta',
  'sialkot',
  'gujranwala',
  'hyderabad',
  'abbottabad',
  'murree',
  'bahawalpur',
  'sargodha',
  'sukkur',
  'gujrat',
  'sheikhupura',
  'jhelum',
  'sahiwal',
  'okara',
  'kasur',
  'taxila',
  'wah cantt',
  'mardan',
  'swat',
  'gilgit',
  'gwadar',
  'mirpur',
  'muzaffarabad',
  'dera ghazi khan',
  'attock',
  'chakwal',
  'mianwali',
  'لاہور',
  'کراچی',
  'اسلام آباد',
  'راولپنڈی',
  'فیصل آباد',
  'ملتان',
  'پشاور',
  'کوئٹہ',
  'سیالکوٹ',
  'گوجرانوالہ',
  'حیدرآباد',
  'مری',
  'بہاولپور',
  'سرگودھا',
  'سکھر',
  'گجرات',
  'شیخوپورہ',
  'جہلم',
  'اوکاڑہ',
  'قصور',
];

// Recognized Highways & Expressways
export const HIGHWAYS_AND_ROADS = [
  'm1',
  'm2',
  'm3',
  'm4',
  'm5',
  'm9',
  'm-1',
  'm-2',
  'm-3',
  'm-4',
  'm-5',
  'm-9',
  'motorway',
  'highway',
  'gt road',
  'g.t. road',
  'ring road',
  'expressway',
  'bypass',
  'canal road',
  'mall road',
  'jail road',
  'ferozepur road',
  'kashmir highway',
  'srinagar highway',
  'islamabad expressway',
  'shahrah-e-faisal',
  'i.i. chundrigar',
  'super highway',
  'northern bypass',
  'airport road',
  'clifton',
  'gulberg',
  'dha',
  'defence',
  'bahria',
  'model town',
  'johar town',
  'cantt',
  'blue area',
  'f-6',
  'f-7',
  'f-8',
  'f-10',
  'f-11',
  'g-11',
  'i-8',
  'i-9',
  'saddar',
  'korangi',
  'gulshan',
  'nazimabad',
  'tariq road',
  'gulistan-e-johar',
  'allama iqbal town',
  'township',
  'wapda town',
  'valencia',
  'موٹروے',
  'رنگ روڈ',
  'جی ٹی روڈ',
  'شاہراہ',
  'ایکسپریس وے',
  'گلبرگ',
  'ڈی ایچ اے',
  'بحریہ',
  'کینٹ',
  'ماڈل ٹاؤن',
  'جوہر ٹاؤن',
  'بلو ایریا',
  'صدر',
];

// Generic address indicators
export const ADDRESS_KEYWORDS = [
  'road',
  'rd',
  'street',
  'st',
  'chowk',
  'flyover',
  'interchange',
  'toll plaza',
  'sector',
  'block',
  'phase',
  'town',
  'bazaar',
  'market',
  'bridge',
  'pul',
  'stop',
  'station',
  'avenue',
  'boulevard',
  'lane',
  'plaza',
  'pump',
  'petrol pump',
  'hospital',
  'university',
  'روڈ',
  'چوک',
  'پل',
  'انٹرچینج',
  'ٹول پلازہ',
  'سیکٹر',
  'بلاک',
  'فیز',
  'ٹاؤن',
  'بازار',
  'مارکیٹ',
  'اسٹاپ',
  'پلازہ',
  'پاس',
  'قریب',
  'سامنے',
];

// Recognized Vehicle Categories
export const VEHICLE_CATEGORIES = [
  {
    type: 'car',
    labelEn: 'Car',
    labelUr: 'کار',
    keywords: [
      'car',
      'sedan',
      'hatchback',
      'suv',
      'jeep',
      'crossover',
      'corolla',
      'civic',
      'city',
      'alto',
      'mehran',
      'cultus',
      'wagonr',
      'wagon r',
      'yaris',
      'vitz',
      'prius',
      'aqua',
      'passo',
      'mira',
      'sportage',
      'tucson',
      'prado',
      'land cruiser',
      'hilux',
      'fortuner',
      'honda',
      'toyota',
      'suzuki',
      'hyundai',
      'kia',
      'mg',
      'changan',
      'haval',
      'audi',
      'bmw',
      'mercedes',
      'گاڑی',
      'کار',
      'سوک',
      'کرولا',
      'آلٹو',
      'مہران',
      'سڈان',
      'جیپ',
    ],
  },
  {
    type: 'bike',
    labelEn: 'Bike',
    labelUr: 'موٹر سائیکل',
    keywords: [
      'bike',
      'motorbike',
      'motorcycle',
      'scooter',
      'heavy bike',
      '70cc',
      '125cc',
      '150cc',
      'cd70',
      'cd 70',
      'cg125',
      'cg 125',
      'honda 125',
      'yamaha',
      'suzuki 110',
      'موٹر سائیکل',
      'بائیک',
      'موٹرسائیکل',
    ],
  },
  {
    type: 'rickshaw',
    labelEn: 'Rickshaw',
    labelUr: 'رکشہ',
    keywords: ['rickshaw', 'auto', 'chingchi', 'cng rickshaw', 'loader rickshaw', 'رکشہ', 'چنگچی'],
  },
  {
    type: 'van',
    labelEn: 'Van',
    labelUr: 'وین',
    keywords: ['van', 'hiace', 'bolan', 'carry dabba', 'carry', 'every', 'hijet', 'apv', 'minivan', 'grand cabin', 'ویگن', 'وین', 'ڈبہ'],
  },
  {
    type: 'truck',
    labelEn: 'Truck',
    labelUr: 'ٹرک',
    keywords: ['truck', 'shehzore', 'shahzore', 'mazda', 'hino', 'pickup', 'dumper', 'isuzu', 'ٹرک', 'شہزور', 'پک اپ'],
  },
  {
    type: 'bus',
    labelEn: 'Bus / Coaster',
    labelUr: 'بس',
    keywords: ['bus', 'coaster', 'coach', 'daewoo', 'بس', 'کوسٹر'],
  },
];

// Model catalogs per vehicle type
export const VEHICLE_MODELS = {
  car: {
    typeNameEn: 'car',
    typeNameUr: 'کار',
    questionEn: 'Which car model?',
    questionUr: 'کون سی کار کا ماڈل؟',
    phoneticUr: 'Aap ki car ka model kya hai?',
    modelsEn: ['Toyota Corolla', 'Honda Civic', 'Suzuki Alto', 'Suzuki Cultus'],
    modelsUr: ['ٹویوٹا کرولا', 'ہونڈا سوک', 'سوزوکی آلٹو', 'سوزوکی کلٹس'],
    recognizedModels: [
      'corolla', 'civic', 'city', 'alto', 'mehran', 'cultus', 'wagonr', 'wagon r',
      'yaris', 'vitz', 'prius', 'aqua', 'passo', 'mira', 'sportage', 'tucson',
      'prado', 'land cruiser', 'hilux', 'fortuner', 'swift', 'picanto', 'alsvin',
      'elantra', 'sonata', 'haval', 'stonic', 'sorento', 'br-v', 'brv', 'cr-v', 'crv',
      'کرولا', 'سوک', 'آلٹو', 'مہران', 'کلٹس', 'سٹی', 'یارس', 'ویٹز', 'پراڈو'
    ],
  },
  bike: {
    typeNameEn: 'bike',
    typeNameUr: 'بائیک',
    questionEn: 'Which bike model?',
    questionUr: 'کون سی بائیک کا ماڈل؟',
    phoneticUr: 'Aap ki bike ka model kya hai?',
    modelsEn: ['Honda CD 70', 'Honda CG 125', 'Yamaha YBR 125', 'Suzuki GS 150'],
    modelsUr: ['ہونڈا CD 70', 'ہونڈا CG 125', 'یاماہا YBR 125', 'سوزوکی GS 150'],
    recognizedModels: [
      'cd 70', 'cd70', 'cg 125', 'cg125', '125', '70', 'ybr 125', 'ybr125', 'ybr',
      'gs 150', 'gs150', 'gr 150', 'pridor', 'gd 110', 'gd110', 'road prince', 'united 70',
      'سی ڈی 70', 'سی جی 125', 'یاماہا'
    ],
  },
  van: {
    typeNameEn: 'van',
    typeNameUr: 'وین',
    questionEn: 'Which van model?',
    questionUr: 'کون سی وین کا ماڈل؟',
    phoneticUr: 'Aap ki van ka model kya hai?',
    modelsEn: ['Suzuki Bolan', 'Toyota HiAce', 'Suzuki Every', 'Daihatsu Hijet'],
    modelsUr: ['سوزوکی بولان', 'ٹویوٹا ہائی ایس', 'سوزوکی ایوری', 'ڈائی ہاٹسو ہائی جیٹ'],
    recognizedModels: [
      'bolan', 'hiace', 'every', 'hijet', 'apv', 'carry', 'carry dabba', 'grand cabin',
      'بولان', 'ہائی ایس', 'ایوری'
    ],
  },
  truck: {
    typeNameEn: 'truck',
    typeNameUr: 'ٹرک',
    questionEn: 'Which truck model?',
    questionUr: 'کون سا ٹرک ماڈل؟',
    phoneticUr: 'Aap ki truck ka model kya hai?',
    modelsEn: ['Hyundai Shehzore', 'Master Shehzore', 'Hino', 'Isuzu'],
    modelsUr: ['ہیونڈائی شہزور', 'ماسٹر شہزور', 'ہینو', 'ایسوزو'],
    recognizedModels: [
      'shehzore', 'shahzore', 'hino', 'isuzu', 'mazda', 'faw', 'dumper',
      'شہزور', 'ہینو', 'ایسوزو'
    ],
  },
  rickshaw: {
    typeNameEn: 'rickshaw',
    typeNameUr: 'رکشہ',
    // Rickshaws do not have models in the form/system -> skipped!
    modelsEn: [],
    modelsUr: [],
    recognizedModels: [],
  },
};

/**
 * Checks whether a given vehicle type requires a model sub-step.
 */
export function typeHasModels(type) {
  if (!type) return false;
  const key = type.toLowerCase();
  const normalizedKey = (key === 'bike / motorcycle' || key === 'motorcycle' || key === 'موٹر سائیکل' || key === 'بائیک')
    ? 'bike'
    : (key === 'کار' ? 'car' : (key === 'وین' ? 'van' : (key === 'ٹرک' ? 'truck' : (key === 'رکشہ' ? 'rickshaw' : key))));
  const cfg = VEHICLE_MODELS[normalizedKey];
  return !!(cfg && cfg.modelsEn && cfg.modelsEn.length > 0);
}

/* =========================================================================
 * VALIDATORS
 * ========================================================================= */

/**
 * Validates problem input.
 * Must match one of [Flat tyre, Battery, Towing, Fuel, Locked out, Engine problem, Other]
 * or common synonyms / Urdu equivalents.
 */
export function validateProblem(input, language = 'en') {
  if (!input || typeof input !== 'string') return { isValid: false };
  const lower = input.trim().toLowerCase();

  for (const item of CANONICAL_PROBLEMS) {
    if (
      lower === item.canonicalEn.toLowerCase() ||
      lower === item.canonicalUr.toLowerCase() ||
      item.synonyms.some((syn) => lower.includes(syn))
    ) {
      return {
        isValid: true,
        key: item.key,
        value: language === 'ur' ? item.canonicalUr : item.canonicalEn,
      };
    }
  }

  return { isValid: false };
}

/**
 * Validates location input.
 * Accepts GPS coordinates or recognized Pakistan city / highway / locality / landmark.
 * Rejects random words.
 */
export function validateLocation(input) {
  if (!input || typeof input !== 'string') return { isValid: false };
  const raw = input.trim();
  const lower = raw.toLowerCase();

  // 1. Check for GPS result or coordinate pattern or location share keywords
  const isGpsOrLocationShare =
    lower.includes('gps') ||
    lower.includes('coords') ||
    lower.includes('current location') ||
    lower.includes('my location') ||
    lower.includes('live location') ||
    lower.includes('share location') ||
    lower.includes('لوکیشن') ||
    /\d+(\.\d+)?°?\s*[ns]?\s*,\s*\d+(\.\d+)?°?\s*[ew]?/i.test(lower) ||
    /(\d+\.\d{3,})/.test(lower);

  if (isGpsOrLocationShare) {
    const cleanValue = raw.replace(/^[📍\s]+/, '').trim() || 'Current GPS Location';
    return { isValid: true, value: cleanValue, isGps: true };
  }

  // Reject extremely short or purely numeric inputs
  if (raw.length < 3 || /^\d+$/.test(raw)) {
    return { isValid: false };
  }

  // 2. Check for Pakistani cities
  const matchesCity = PAKISTAN_CITIES.some((city) => lower.includes(city));
  if (matchesCity) {
    return { isValid: true, value: raw };
  }

  // 3. Check for Motorways & Highways
  const matchesHighway = HIGHWAYS_AND_ROADS.some((road) => lower.includes(road));
  if (matchesHighway) {
    return { isValid: true, value: raw };
  }

  // 4. Check for address indicators (e.g. "near hospital", "Canal Road", "Main Bazaar")
  const matchesAddressWord = ADDRESS_KEYWORDS.some((kw) => lower.includes(kw));
  if (matchesAddressWord) {
    return { isValid: true, value: raw };
  }

  // Reject random words
  return { isValid: false };
}

/**
 * Validates vehicle type input (Car, Bike, Rickshaw, Van, Truck).
 */
export function validateVehicleType(input, language = 'en') {
  if (!input || typeof input !== 'string') return { isValid: false };
  const raw = input.trim();
  const lower = raw.toLowerCase();

  for (const cat of VEHICLE_CATEGORIES) {
    if (
      lower === cat.type ||
      lower === cat.labelEn.toLowerCase() ||
      lower === cat.labelUr.toLowerCase() ||
      cat.keywords.some((kw) => {
        const regex = new RegExp(`(^|\\b|\\s)${kw}(\\b|\\s|$)`, 'i');
        return regex.test(lower) || lower === kw;
      })
    ) {
      const label = language === 'ur' ? cat.labelUr : cat.labelEn;
      return {
        isValid: true,
        type: cat.type,
        value: label,
      };
    }
  }

  return { isValid: false };
}

/**
 * Validates vehicle model input against chip list for the selected type,
 * plus "Other" (accepts free text) and "Skip". Rejects random / off-topic speech.
 */
export function validateVehicleModel(input, vehicleType = 'car', language = 'en') {
  if (!input || typeof input !== 'string') return { isValid: false };
  const raw = input.trim();
  const lower = raw.toLowerCase();

  // 1. Check for "Skip"
  const isSkip =
    lower === 'skip' ||
    lower === 'pass' ||
    lower === 'none' ||
    lower === 'no model' ||
    lower === 'skip model' ||
    lower === 'leave it' ||
    lower === 'چھوڑیں' ||
    lower === 'چھوڑ دو' ||
    lower === 'سکپ';
  if (isSkip) {
    return {
      isValid: true,
      isSkipped: true,
      value: language === 'ur' ? 'چھوڑ دیا' : 'Skip',
      model: '',
    };
  }

  // 2. Check for "Other"
  const isOther =
    lower === 'other' ||
    lower === 'something else' ||
    lower === 'different' ||
    lower === 'دیگر' ||
    lower === 'دوسرا' ||
    lower === 'کوئی اور';
  if (isOther) {
    return {
      isValid: true,
      isOther: true,
      value: language === 'ur' ? 'دیگر' : 'Other',
      model: language === 'ur' ? 'دیگر' : 'Other',
    };
  }

  // 3. Custom free-text prefixed with "other:"
  const otherMatch = raw.match(/^(?:other|دیگر|دوسرا)[\s:-]+(.+)$/i);
  if (otherMatch && otherMatch[1].trim().length >= 2) {
    const custom = otherMatch[1].trim();
    return {
      isValid: true,
      value: custom,
      model: custom,
    };
  }

  const normType = (vehicleType || 'car').toLowerCase();
  const vTypeKey = (normType === 'bike / motorcycle' || normType === 'motorcycle' || normType === 'موٹر سائیکل' || normType === 'بائیک')
    ? 'bike'
    : (normType === 'کار' ? 'car' : (normType === 'وین' ? 'van' : (normType === 'ٹرک' ? 'truck' : (normType === 'رکشہ' ? 'rickshaw' : normType))));

  const modelConfig = VEHICLE_MODELS[vTypeKey] || VEHICLE_MODELS.car;

  // 4. Check against predefined chips for this type
  const chipsList = language === 'ur' ? modelConfig.modelsUr : modelConfig.modelsEn;
  for (let i = 0; i < chipsList.length; i++) {
    const chip = chipsList[i];
    const enChip = modelConfig.modelsEn[i];
    if (lower === chip.toLowerCase() || lower === enChip.toLowerCase()) {
      return {
        isValid: true,
        value: chip,
        model: enChip,
      };
    }
  }

  // 5. Check against recognized models for this vehicle category
  if (modelConfig.recognizedModels) {
    for (const rec of modelConfig.recognizedModels) {
      if (lower.includes(rec)) {
        const matchingChip = chipsList.find((c) => c.toLowerCase().includes(rec)) ||
          modelConfig.modelsEn.find((c) => c.toLowerCase().includes(rec));
        const finalModel = matchingChip || raw;
        return {
          isValid: true,
          value: finalModel,
          model: finalModel,
        };
      }
    }
  }

  // Reject random or off-topic speech
  return { isValid: false };
}

/**
 * Validates vehicle input.
 * Must be car, bike, rickshaw, van, truck or bus (plus optional make/model).
 */
export function validateVehicle(input, language = 'en') {
  if (!input || typeof input !== 'string') return { isValid: false };
  const raw = input.trim();
  const lower = raw.toLowerCase();

  for (const cat of VEHICLE_CATEGORIES) {
    if (cat.keywords.some((kw) => lower.includes(kw))) {
      const label = language === 'ur' ? cat.labelUr : cat.labelEn;
      const formatted = raw.length > label.length ? raw : label;
      return {
        isValid: true,
        type: cat.type,
        value: formatted,
      };
    }
  }

  return { isValid: false };
}

/**
 * Validates Pakistani phone number format.
 * Format: 03XX-XXXXXXX or +92 3XX XXXXXXX or spoken digits.
 */
export function validatePhone(input) {
  if (!input || typeof input !== 'string') return { isValid: false };

  // Convert spoken word numbers to digits
  let cleaned = input.toLowerCase()
    .replace(/\bzero\b|صفر/gi, '0')
    .replace(/\bone\b|ایک/gi, '1')
    .replace(/\btwo\b|دو/gi, '2')
    .replace(/\bthree\b|تین/gi, '3')
    .replace(/\bfour\b|چار/gi, '4')
    .replace(/\bfive\b|پانچ/gi, '5')
    .replace(/\bsix\b|چھ/gi, '6')
    .replace(/\bseven\b|سات/gi, '7')
    .replace(/\beight\b|آٹھ/gi, '8')
    .replace(/\bnine\b|نو/gi, '9')
    .replace(/[^0-9]/g, '');

  // Handle +92 or 92 prefix
  if (cleaned.startsWith('92') && cleaned.length === 12) {
    cleaned = '0' + cleaned.slice(2);
  }

  // Pakistan mobile numbers must have exactly 11 digits and start with 030X to 034X
  const isValidPakistanMobile = /^03[0-4][0-9]\d{7}$/.test(cleaned);

  if (isValidPakistanMobile) {
    const formatted = `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
    return {
      isValid: true,
      value: formatted,
      raw: cleaned,
    };
  }

  return { isValid: false };
}

/**
 * Validates summary confirmation ("yes", "confirm", "proceed", "haan", etc.)
 */
export function validateSummary(input) {
  if (!input || typeof input !== 'string') return { isValid: false };
  const lower = input.trim().toLowerCase();
  const isConfirm =
    lower.includes('yes') ||
    lower.includes('confirm') ||
    lower.includes('ok') ||
    lower.includes('okay') ||
    lower.includes('proceed') ||
    lower.includes('dispatch') ||
    lower.includes('start') ||
    lower.includes('haan') ||
    lower.includes('theek hai') ||
    lower.includes('جی ہاں') ||
    lower.includes('درست') ||
    lower.includes('ٹھیک ہے') ||
    lower.includes('کنفرم') ||
    lower.includes('تصدیق');
  if (isConfirm) {
    return { isValid: true, value: 'confirmed' };
  }
  return { isValid: false };
}

/**
 * Formats a phone number digit by digit for speech synthesis read-back.
 */
export function getDigitByDigitSpokenText(formattedPhone, language = 'en') {
  if (!formattedPhone) return '';
  const digits = formattedPhone.replace(/[^0-9]/g, '').split('');

  if (language === 'ur') {
    const urduDigits = ['صفر', 'ایک', 'دو', 'تین', 'چار', 'پانچ', 'چھ', 'سات', 'آٹھ', 'نو'];
    return digits.map((d) => urduDigits[Number(d)] || d).join(' ');
  }

  const enDigits = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  return digits.map((d) => enDigits[Number(d)] || d).join(' ');
}

/* =========================================================================
 * STEP QUESTIONS & GUIDANCE GENERATOR
 * ========================================================================= */

/* =========================================================================
 * STEP DEFINITIONS & GUIDANCE GENERATOR (Single Source of Truth)
 * ========================================================================= */

/**
 * Returns the canonical step definition object for any (step, subStep) pair.
 * The question text, quick-reply chips, spoken prompt, placeholder text,
 * and validator are ALL derived from this single step object.
 */
export function getStepDefinition(step, subStep = null, language = 'en', collectedData = {}) {
  const isUrdu = language === 'ur';

  // Normalize subStep for vehicle
  const effectiveSubStep = step === STEPS.VEHICLE
    ? (subStep || SUBSTEPS.VEHICLE_TYPE)
    : null;

  switch (step) {
    case STEPS.PROBLEM: {
      const replyText = isUrdu
        ? 'سلام! میں آپ کا ونگ مین اسسٹنٹ ہوں۔ آپ کی گاڑی کے ساتھ کیا مسئلہ پیش آیا ہے؟ (مثلاً: فلیٹ ٹائر، بیٹری ڈیڈ، ٹوئنگ یا فیول ختم)'
        : "I am your Wingman assistant. What's wrong with your vehicle? (e.g. Flat tyre, Dead battery, Towing, or Fuel delivery)";
      const phoneticText = isUrdu
        ? 'Salam! Main aap ka Wingman assistant hoon. Aap ki gaari ke saath kya masla pesh aaya hai? Jaise Flat tyre, Battery dead, Towing ya Fuel?'
        : "I am your Wingman assistant. What's wrong with your vehicle? For example, Flat tyre, Dead battery, Towing, or Fuel delivery.";
      const quickReplies = isUrdu
        ? ['فلیٹ ٹائر', 'بیٹری ڈیڈ', 'ٹوئنگ چاہیے', 'فیول ختم', 'گاڑی بند/لاک', 'انجن کی خرابی']
        : ['Flat tyre', 'Battery', 'Towing', 'Fuel', 'Locked out', 'Engine problem'];
      const placeholder = isUrdu
        ? 'مثلاً: فلیٹ ٹائر، بیٹری، ٹوئنگ، فیول...'
        : 'e.g. Flat tyre, Dead battery, Towing, Locked out...';
      const wrongAnswerMessage = isUrdu
        ? 'براہ کرم بتائیں کہ گاڑی کے ساتھ کیا مسئلہ ہے (مثلاً: فلیٹ ٹائر، بیٹری، ٹوئنگ، فیول ختم، یا گاڑی لاک)۔'
        : 'Please specify the vehicle issue (for example: Flat tyre, Dead battery, Towing, Fuel delivery, or Locked out).';

      return {
        step,
        subStep: null,
        replyText,
        phoneticText,
        quickReplies,
        placeholder,
        wrongAnswerMessage,
        validator: (input) => validateProblem(input, language),
      };
    }

    case STEPS.LOCATION: {
      const prob = collectedData.problem || (isUrdu ? 'مسئلہ' : 'problem');
      const replyText = isUrdu
        ? `سمجھ گیا، ${prob}۔ آپ اس وقت کس جگہ یا شاہراہ پر موجود ہیں؟`
        : `Got it: ${prob}. What is your current breakdown location, highway, or landmark?`;
      const phoneticText = isUrdu
        ? `Samajh gaya, ${prob}. Aap is waqt kis jagah ya highway par mojood hain?`
        : replyText;
      const quickReplies = isUrdu
        ? ['📍 میری لائیو لوکیشن استعمال کریں', 'لاہور رنگ روڈ', 'موٹروے M2', 'اسلام آباد ایکسپریس وے']
        : ['📍 Share Current Location', 'Lahore Ring Road', 'Motorway M2', 'Islamabad Expressway'];
      const placeholder = isUrdu
        ? 'مثلاً: لاہور رنگ روڈ، موٹروے M2...'
        : 'e.g. Lahore Ring Road, Motorway M2 Exit 12...';
      const wrongAnswerMessage = isUrdu
        ? 'براہ کرم کوئی معروف جگہ، شہر، یا شاہراہ بتائیں (مثلاً: لاہور رنگ روڈ، موٹروے M2، یا بلیو ایریا اسلام آباد)۔'
        : 'Please provide a recognizable place name, city, or highway in Pakistan (e.g. Lahore Ring Road, Motorway M2, or Blue Area Islamabad).';

      return {
        step,
        subStep: null,
        replyText,
        phoneticText,
        quickReplies,
        placeholder,
        wrongAnswerMessage,
        validator: (input) => validateLocation(input),
      };
    }

    case STEPS.VEHICLE: {
      if (effectiveSubStep === SUBSTEPS.VEHICLE_MODEL) {
        const vTypeRaw = (collectedData.vehicleType || 'car').toLowerCase();
        const vTypeKey = (vTypeRaw === 'bike / motorcycle' || vTypeRaw === 'motorcycle' || vTypeRaw === 'موٹر سائیکل' || vTypeRaw === 'بائیک')
          ? 'bike'
          : (vTypeRaw === 'کار' ? 'car' : (vTypeRaw === 'وین' ? 'van' : (vTypeRaw === 'ٹرک' ? 'truck' : (vTypeRaw === 'رکشہ' ? 'rickshaw' : vTypeRaw))));

        const modelCfg = VEHICLE_MODELS[vTypeKey] || VEHICLE_MODELS.car;

        const replyText = isUrdu ? modelCfg.questionUr : modelCfg.questionEn;
        const phoneticText = isUrdu ? modelCfg.phoneticUr : replyText;
        const quickReplies = isUrdu
          ? [...modelCfg.modelsUr, 'دیگر', 'چھوڑیں']
          : [...modelCfg.modelsEn, 'Other', 'Skip'];
        const placeholder = isUrdu
          ? 'ماڈل بتائیں، یا دیگر / چھوڑیں منتخب کریں...'
          : `e.g. ${modelCfg.modelsEn[0] || 'Corolla'}, Other, or Skip...`;
        const wrongAnswerMessage = isUrdu
          ? 'براہ کرم دیے گئے ماڈل آپشنز میں سے انتخاب کریں، یا "دیگر" / "چھوڑیں" کہیں۔'
          : `Please choose your ${modelCfg.typeNameEn} model from the options, or select "Other" or "Skip".`;

        return {
          step,
          subStep: SUBSTEPS.VEHICLE_MODEL,
          vehicleType: vTypeKey,
          replyText,
          phoneticText,
          quickReplies,
          placeholder,
          wrongAnswerMessage,
          validator: (input) => validateVehicleModel(input, vTypeKey, language),
        };
      }

      // Default subStep: VEHICLE_TYPE
      const replyText = isUrdu
        ? 'آپ کی گاڑی کی قسم کیا ہے؟ (کار، موٹر سائیکل، رکشہ، وین یا ٹرک)'
        : 'What type of vehicle is it? (Car, Bike, Rickshaw, Van, or Truck)';
      const phoneticText = isUrdu
        ? 'Aap ki gaari ki type kya hai? Jaise Car, Motorcycle, Rickshaw, Van ya Truck?'
        : replyText;
      const quickReplies = isUrdu
        ? ['کار', 'موٹر سائیکل', 'رکشہ', 'وین', 'ٹرک']
        : ['Car', 'Bike', 'Rickshaw', 'Van', 'Truck'];
      const placeholder = isUrdu
        ? 'مثلاً: کار، بائیک، رکشہ، وین یا ٹرک...'
        : 'e.g. Car, Bike, Rickshaw, Van, or Truck...';
      const wrongAnswerMessage = isUrdu
        ? 'براہ کرم گاڑی کی قسم بتائیں: کار، موٹر سائیکل، رکشہ، وین یا ٹرک۔'
        : 'Please specify your vehicle type: Car, Bike, Rickshaw, Van, or Truck.';

      return {
        step,
        subStep: SUBSTEPS.VEHICLE_TYPE,
        replyText,
        phoneticText,
        quickReplies,
        placeholder,
        wrongAnswerMessage,
        validator: (input) => validateVehicleType(input, language),
      };
    }

    case STEPS.PHONE: {
      const veh = collectedData.vehicle || (isUrdu ? 'گاڑی' : 'vehicle');
      const replyText = isUrdu
        ? `شکریہ! مکینک آپ سے کس 11 ہندسوں کے فون نمبر پر فوری رابطہ کر سکتا ہے؟ (مثلاً: 0300-1234567)`
        : `Got it: ${veh}. What 11-digit mobile number can our dispatched mechanic reach you at? (e.g. 0300-1234567)`;
      const phoneticText = isUrdu
        ? 'Shukriya! Dispatched mechanic aap se kis mobile number par fori raabta kar sakta hai? Jaise 0300-1234567'
        : replyText;
      const quickReplies = isUrdu ? ['0300-1234567', '0321-9876543'] : ['0300-1234567', '0321-9876543'];
      const placeholder = isUrdu ? 'مثلاً: 0300-1234567...' : 'e.g. 0300-1234567...';
      const wrongAnswerMessage = isUrdu
        ? 'براہ کرم 11 ہندسوں کا درست پاکستانی موبائل نمبر بتائیں جو 03 سے شروع ہوتا ہو (مثلاً: 0300-1234567)۔'
        : 'Please provide a valid 11-digit Pakistan mobile number starting with 03 (e.g. 0300-1234567).';

      return {
        step,
        subStep: null,
        replyText,
        phoneticText,
        quickReplies,
        placeholder,
        wrongAnswerMessage,
        validator: (input) => validatePhone(input),
      };
    }

    case STEPS.SUMMARY: {
      const spokenDigits = getDigitByDigitSpokenText(collectedData.phone, language);
      const replyText = isUrdu
        ? `بہت شکریہ! میں نے آپ کا رابطہ نمبر ${collectedData.phone} نوٹ کر لیا ہے۔ آپ کی امدادی درخواست کا خلاصہ تیار ہے۔ براہ کرم نیچے تصدیق کریں تاکہ مکینک روانہ کیا جائے:`
        : `Thank you! I noted your phone as ${collectedData.phone}. Here is your assistance summary. Please confirm below to dispatch the nearest verified mechanic:`;
      const phoneticText = isUrdu
        ? `Bohat shukriya! Aap ka number note ho gaya hai: ${spokenDigits}. Barah e karam details tasdeeq karein taake mechanic dispatch kiya ja sake.`
        : `Thank you! I noted your phone as: ${spokenDigits}. Please confirm below to dispatch the mechanic:`;
      const quickReplies = isUrdu ? ['درخواست کی تصدیق کریں', 'تفصیلات تبدیل کریں'] : ['Confirm & Dispatch', 'Edit details'];
      const placeholder = isUrdu ? 'تصدیق کے لیے "درست" کہیں یا بٹن دبائیں...' : 'Say "Confirm" or tap the button below...';
      const wrongAnswerMessage = isUrdu
        ? 'براہ کرم تصدیق کریں یا تفصیلات تبدیل کریں۔'
        : 'Please confirm the request or edit the details.';

      return {
        step,
        subStep: null,
        replyText,
        phoneticText,
        quickReplies,
        placeholder,
        wrongAnswerMessage,
        validator: (input) => validateSummary(input),
      };
    }

    case STEPS.EMERGENCY: {
      const replyText = isUrdu
        ? `⚠️ ہنگامی انتباہ: اگر کوئی حادثہ، آگ یا چوٹ ہے تو براہ کرم فوری طور پر ٹریفک سے دور محفوظ مقام پر جائیں اور فوری امدادی نمبر ${PLACEHOLDERS.EMERGENCY_PHONE} پر کال کریں۔`
        : `⚠️ EMERGENCY SAFETY ALERT: If there is an accident, injury, or fire hazard, immediately move to a safe location away from oncoming traffic and call local emergency services (${PLACEHOLDERS.EMERGENCY_PHONE}) right now.`;
      const phoneticText = isUrdu
        ? 'Emergency Alert: Barah e karam mehfooz jagah par jaayein aur Rescue 1122 par call karein.'
        : replyText;
      const quickReplies = isUrdu
        ? ['میں محفوظ ہوں، مکینک چاہیے', 'حادثہ نہیں ہے', 'کال ریسکیو 1122']
        : ["I'm safe, need a mechanic", 'No accident, just broke down', 'Call Emergency 1122'];
      const placeholder = isUrdu ? 'ریسکیو 1122 پر کال کریں...' : 'Call emergency or reply here...';

      return {
        step,
        subStep: null,
        replyText,
        phoneticText,
        quickReplies,
        placeholder,
        wrongAnswerMessage: '',
        validator: () => ({ isValid: false }),
      };
    }

    case STEPS.CANCEL: {
      const replyText = isUrdu
        ? 'درخواست روک دی گئی ہے۔ آپ نیچے دیے گئے بٹن سے ہمارے عملے سے براہ راست کال یا واٹس ایپ پر رابطہ کر سکتے ہیں۔'
        : 'Request paused. You can speak directly with our 24/7 human dispatch team via Call or WhatsApp below.';
      const phoneticText = isUrdu
        ? 'Request rok di gayi hai. Aap direct call ya WhatsApp kar saktay hain.'
        : replyText;
      const quickReplies = isUrdu ? ['دوبارہ شروع کریں', 'کال کریں'] : ['Start Over', 'Call Now'];
      const placeholder = isUrdu ? 'دوبارہ شروع کریں...' : 'Start over or call...';

      return {
        step,
        subStep: null,
        replyText,
        phoneticText,
        quickReplies,
        placeholder,
        wrongAnswerMessage: '',
        validator: () => ({ isValid: false }),
      };
    }

    default:
      return {
        step,
        subStep: null,
        replyText: '',
        phoneticText: '',
        quickReplies: [],
        placeholder: '',
        wrongAnswerMessage: '',
        validator: () => ({ isValid: false }),
      };
  }
}

/**
 * Asserts that the chips shown belong to the step whose question is displayed.
 * Logs a warning in debug mode if they do not match.
 */
export function assertStepChipsMatch(step, subStep, displayedQuestion, chips, language = 'en', collectedData = {}) {
  const stepDef = getStepDefinition(step, subStep, language, collectedData);
  const expectedChips = stepDef.quickReplies;

  const chipsMatch =
    Array.isArray(chips) &&
    chips.length === expectedChips.length &&
    chips.every((c, i) => c === expectedChips[i]);

  if (!chipsMatch) {
    console.warn(
      `[Wingman Voice Assistant ASSERTION WARNING] Step chips mismatch! Chips shown do not belong to step "${step}${subStep ? `/${subStep}` : ''}" whose question is displayed.`,
      {
        step,
        subStep,
        displayedQuestion,
        expectedQuestion: stepDef.replyText,
        actualChips: chips,
        expectedChips,
      }
    );
    return false;
  }
  return true;
}

/**
 * Backwards-compatible step question generator delegating to getStepDefinition.
 */
export function getStepQuestion(step, language = 'en', collected = {}, subStep = null) {
  const def = getStepDefinition(step, subStep, language, collected);
  return {
    replyText: def.replyText,
    phoneticText: def.phoneticText,
    quickReplies: def.quickReplies,
  };
}

/**
 * Backwards-compatible wrong answer message generator delegating to getStepDefinition.
 */
export function getWrongAnswerTypeMessage(step, language = 'en', subStep = null) {
  const def = getStepDefinition(step, subStep, language);
  return def.wrongAnswerMessage;
}

/* =========================================================================
 * SINGLE REDUCER / STATE MACHINE FUNCTION: handleUserInput
 * ========================================================================= */

export const DEBUG_VOICE_ASSISTANT = true;

/**
 * Pure state machine transition function.
 * 
 * Takes current state and user input, validates input against the CURRENT step/subStep,
 * updates retry counters and collected data, manages fallback flags, and returns
 * the next atomic state and response.
 *
 * @param {typeof INITIAL_STATE} state Current assistant state
 * @param {string} userInput User's voice transcript, chip tap, or typed text
 * @param {Object} options Optional settings: confidence, language, debug
 * @returns {Object} nextState Complete atomic next state with assistant response
 */
export function handleUserInput(state = INITIAL_STATE, userInput = '', options = {}) {
  const DEBUG = options.debug !== undefined ? options.debug : DEBUG_VOICE_ASSISTANT;
  const lang = options.language || state.language || 'en';
  const isUrdu = lang === 'ur';
  const rawText = (userInput || '').trim();
  const lower = rawText.toLowerCase();

  // Confidence check: only treat as low confidence if explicit number > 0 and < 0.6
  // (In Chrome desktop, confidence is often 0 or undefined, so don't penalize valid speech)
  const rawConfidence = typeof options.confidence === 'number' ? options.confidence : 1.0;
  const isLowConfidence = rawConfidence > 0 && rawConfidence < 0.6;

  // Active step & state clones
  const currentStep = state.currentStep || STEPS.PROBLEM;
  const currentSubStep = state.currentSubStep !== undefined
    ? state.currentSubStep
    : (currentStep === STEPS.VEHICLE ? SUBSTEPS.VEHICLE_TYPE : null);

  const activeStepKey = currentStep === STEPS.VEHICLE
    ? (currentSubStep === SUBSTEPS.VEHICLE_MODEL ? 'vehicleModel' : 'vehicleType')
    : currentStep;

  const attempts = {
    problem: 0,
    location: 0,
    vehicle: 0,
    vehicleType: 0,
    vehicleModel: 0,
    phone: 0,
    ...(state.attempts || {}),
  };

  const collectedData = {
    problem: '',
    problemKey: '',
    location: '',
    vehicle: '',
    vehicleType: '',
    vehicleModel: '',
    phone: '',
    ...(state.collectedData || {}),
  };
  let offTopicCount = state.offTopicCount || 0;

  // Current step definition (Single source of truth)
  const currentStepDef = getStepDefinition(currentStep, currentSubStep, lang, collectedData);

  // Debug Log BEFORE
  if (DEBUG) {
    console.log('[Wingman Voice Assistant - INPUT BEFORE]', {
      step: currentStep,
      subStep: currentSubStep,
      activeStepKey,
      rawTranscript: rawText,
      intent: null,
      validationResult: null,
      confidence: rawConfidence,
      attempts: { ...attempts },
      showFallback: !!state.showFallback,
      offTopicCount,
    });
  }

  // ── 1. EMERGENCY CHECK (Accidents, fires, medical injuries) ──
  if (EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw))) {
    const emergDef = getStepDefinition(STEPS.EMERGENCY, null, lang, collectedData);

    const nextState = {
      ...state,
      currentStep: STEPS.EMERGENCY,
      currentSubStep: null,
      collectedData,
      attempts,
      showFallback: true,
      fallbackType: 'emergency',
      offTopicCount,
      language: lang,
      intent: INTENTS.EMERGENCY,
      extractedValue: null,
      validationResult: false,
      replyText: emergDef.replyText,
      phoneticText: emergDef.phoneticText,
      quickReplies: emergDef.quickReplies,
      placeholder: emergDef.placeholder,
      editableChip: null,
      isEmergency: true,
      isSummary: false,
      isLocationPrompt: false,
      isCancel: false,
      isOffTopicLimit: false,
    };

    if (DEBUG) {
      assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
      console.log('[Wingman Voice Assistant - INPUT AFTER]', {
        step: nextState.currentStep,
        subStep: nextState.currentSubStep,
        rawTranscript: rawText,
        intent: nextState.intent,
        validationResult: false,
        attempts: { ...nextState.attempts },
        showFallback: nextState.showFallback,
      });
    }
    return nextState;
  }

  // ── 2. CANCEL OR HUMAN OPERATOR CHECK ──
  if (CANCEL_KEYWORDS.some((kw) => lower.includes(kw))) {
    const cancelDef = getStepDefinition(STEPS.CANCEL, null, lang, collectedData);

    const nextState = {
      ...state,
      currentStep: STEPS.CANCEL,
      currentSubStep: null,
      collectedData,
      attempts,
      showFallback: true,
      fallbackType: 'contact',
      offTopicCount,
      language: lang,
      intent: INTENTS.CANCEL_OR_HUMAN,
      extractedValue: null,
      validationResult: false,
      replyText: cancelDef.replyText,
      phoneticText: cancelDef.phoneticText,
      quickReplies: cancelDef.quickReplies,
      placeholder: cancelDef.placeholder,
      editableChip: null,
      isEmergency: false,
      isSummary: false,
      isLocationPrompt: false,
      isCancel: true,
      isOffTopicLimit: false,
    };

    if (DEBUG) {
      assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
      console.log('[Wingman Voice Assistant - INPUT AFTER]', {
        step: nextState.currentStep,
        subStep: nextState.currentSubStep,
        rawTranscript: rawText,
        intent: nextState.intent,
        validationResult: false,
        attempts: { ...nextState.attempts },
        showFallback: nextState.showFallback,
      });
    }
    return nextState;
  }

  // ── 3. FAQ QUESTIONS (Pricing, How it works, Safety, Coverage) ──
  const isPricing =
    lower.includes('price') ||
    lower.includes('cost') ||
    lower.includes('fee') ||
    lower.includes('rate') ||
    lower.includes('قیمت') ||
    lower.includes('کتنے پیسے') ||
    lower.includes('چارجز');
  const isHowItWorks =
    lower.includes('how it work') ||
    lower.includes('process') ||
    lower.includes('طریقہ') ||
    lower.includes('کیسے کام');
  const isSafety =
    lower.includes('safe') ||
    lower.includes('security') ||
    lower.includes('verify') ||
    lower.includes('حفاظت') ||
    lower.includes('سیکیورٹی');
  const isCoverage =
    lower.includes('coverage') ||
    lower.includes('cities') ||
    (lower.includes('where') && lower.includes('operate')) ||
    lower.includes('علاقے') ||
    lower.includes('شہر');

  if (isPricing || isHowItWorks || isSafety || isCoverage) {
    let faqAnswer = '';
    if (isPricing) {
      faqAnswer = isUrdu
        ? `ونگ مین پر ہر سروس کی قیمت پہلے سے طے شدہ ہوتی ہے۔ عام وزٹ ${PLACEHOLDERS.PRICING_RANGE_UR} ہوتی ہے اور بغیر کسی خفیہ چارجز کے کوٹیشن دکھائی جاتی ہے۔`
        : `Wingman provides 100% upfront transparent pricing. Typical emergency visits range around ${PLACEHOLDERS.PRICING_RANGE_EN} with zero hidden charges.`;
    } else if (isHowItWorks) {
      faqAnswer = isUrdu
        ? 'ونگ مین آپ کو قریب ترین تصدیق شدہ مکینک سے 18 منٹ کے اندر جوڑتا ہے۔ آپ لائیو ٹریکنگ کے ساتھ باہمی متفقہ قیمت پر مدد حاصل کرتے ہیں۔'
        : 'Wingman connects you to the nearest biometric-verified mechanic in under 18 minutes with upfront quotes and live GPS tracking.';
    } else if (isSafety) {
      faqAnswer = isUrdu
        ? 'تمام مکینک نادرا بائیو میٹرک اور پولیس تصدیق شدہ ہیں تاکہ آپ محفوظ رہیں۔'
        : 'Every dispatched mechanic undergoes biometric CNIC and criminal background verification before joining.';
    } else {
      faqAnswer = isUrdu
        ? `ونگ مین تمام بڑے شہروں اور موٹرویز پر فعال ہے جن میں ${PLACEHOLDERS.COVERAGE_AREAS_UR} شامل ہیں۔`
        : `Wingman is active across major highways and urban centers: ${PLACEHOLDERS.COVERAGE_AREAS_EN}.`;
    }

    const combinedReply = `${faqAnswer}\n\n${currentStepDef.replyText}`;
    const phoneticText = isUrdu ? `${faqAnswer} ${currentStepDef.phoneticText}` : combinedReply;

    const nextState = {
      ...state,
      currentStep,
      currentSubStep,
      collectedData,
      attempts,
      showFallback: false,
      fallbackType: null,
      offTopicCount,
      language: lang,
      intent: INTENTS.QUESTION,
      extractedValue: null,
      validationResult: false,
      replyText: combinedReply,
      phoneticText,
      quickReplies: currentStepDef.quickReplies,
      placeholder: currentStepDef.placeholder,
      editableChip: null,
      isEmergency: false,
      isSummary: currentStep === STEPS.SUMMARY,
      isLocationPrompt: currentStep === STEPS.LOCATION,
      isCancel: false,
      isOffTopicLimit: false,
    };

    if (DEBUG) {
      assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
      console.log('[Wingman Voice Assistant - INPUT AFTER]', {
        step: nextState.currentStep,
        subStep: nextState.currentSubStep,
        rawTranscript: rawText,
        intent: nextState.intent,
        validationResult: false,
        attempts: { ...nextState.attempts },
        showFallback: nextState.showFallback,
      });
    }
    return nextState;
  }

  // ── 4. CORRECTION INTENT ("no", "I meant", "change location", etc.) ──
  const isExplicitCorrection =
    /^(no|nope|nah)\b/i.test(lower) ||
    lower.includes('i meant') ||
    lower.includes('change it') ||
    lower.includes('change my') ||
    lower.includes('that is wrong') ||
    lower.includes("that's wrong") ||
    lower.includes('wrong number') ||
    lower.includes('wrong location') ||
    lower.includes('wrong problem') ||
    lower.includes('wrong vehicle') ||
    lower.includes('wrong model') ||
    lower.includes('change model') ||
    lower.includes('correction') ||
    lower.includes('نہیں') ||
    lower.includes('غلط ہے') ||
    lower.includes('تبدیل') ||
    lower.includes('بدلو');

  if (isExplicitCorrection) {
    // Check if user provided an inline corrected value
    const inlineProblem = validateProblem(rawText, lang);
    const inlineLocation = validateLocation(rawText);
    const inlineVehicleType = validateVehicleType(rawText, lang);
    const inlinePhone = validatePhone(rawText);

    if (inlineProblem.isValid || inlineLocation.isValid || inlineVehicleType.isValid || inlinePhone.isValid) {
      const field = inlineProblem.isValid
        ? 'problem'
        : inlinePhone.isValid
          ? 'phone'
          : inlineVehicleType.isValid
            ? 'vehicle'
            : 'location';
      const val = inlineProblem.isValid
        ? inlineProblem.value
        : inlinePhone.isValid
          ? inlinePhone.value
          : inlineVehicleType.isValid
            ? inlineVehicleType.value
            : inlineLocation.value;

      collectedData[field] = val;
      if (inlineProblem.isValid && inlineProblem.key) collectedData.problemKey = inlineProblem.key;

      if (field === 'vehicle') {
        collectedData.vehicleType = inlineVehicleType.value;
        collectedData.vehicleModel = ''; // Requirement 6: clear previously selected model
        collectedData.vehicle = inlineVehicleType.value;
      }

      // Reset attempts for corrected field
      attempts[field] = 0;
      if (field === 'vehicle') {
        attempts.vehicleType = 0;
        attempts.vehicleModel = 0;
      }

      // Determine next unfulfilled step or summary
      let nextStep = STEPS.SUMMARY;
      let nextSubStep = null;

      if (!collectedData.problem) {
        nextStep = STEPS.PROBLEM;
      } else if (!collectedData.location) {
        nextStep = STEPS.LOCATION;
      } else if (!collectedData.vehicleType) {
        nextStep = STEPS.VEHICLE;
        nextSubStep = SUBSTEPS.VEHICLE_TYPE;
      } else if (typeHasModels(collectedData.vehicleType) && !collectedData.vehicleModel) {
        nextStep = STEPS.VEHICLE;
        nextSubStep = SUBSTEPS.VEHICLE_MODEL;
      } else if (!collectedData.phone) {
        nextStep = STEPS.PHONE;
      }

      attempts[nextStep] = 0;
      const stepDef = getStepDefinition(nextStep, nextSubStep, lang, collectedData);
      const replyText = isUrdu ? `تبدیلی نوٹ کر لی گئی ہے: ${val}۔\n\n${stepDef.replyText}` : `Updated: ${val}.\n\n${stepDef.replyText}`;
      const phoneticText = isUrdu ? `Updated: ${val}. ${stepDef.phoneticText}` : replyText;

      const nextState = {
        ...state,
        currentStep: nextStep,
        currentSubStep: nextSubStep,
        collectedData,
        attempts,
        showFallback: false,
        fallbackType: null,
        offTopicCount,
        language: lang,
        intent: INTENTS.CORRECTION,
        extractedValue: val,
        validationResult: true,
        replyText,
        phoneticText,
        quickReplies: stepDef.quickReplies,
        placeholder: stepDef.placeholder,
        editableChip: {
          step: field,
          label: isUrdu ? `${field}: ${val} ✎` : `${field}: ${val} ✎`,
          value: val,
        },
        isEmergency: false,
        isSummary: nextStep === STEPS.SUMMARY,
        isLocationPrompt: nextStep === STEPS.LOCATION,
        isCancel: false,
        isOffTopicLimit: false,
      };

      if (DEBUG) {
        assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
        console.log('[Wingman Voice Assistant - INPUT AFTER]', {
          step: nextState.currentStep,
          subStep: nextState.currentSubStep,
          rawTranscript: rawText,
          intent: nextState.intent,
          validationResult: true,
          attempts: { ...nextState.attempts },
          showFallback: false,
        });
      }
      return nextState;
    }

    // Generic correction prompt (user asked to change a step)
    let stepToEdit = currentStep;
    let subStepToEdit = null;

    if (lower.includes('problem') || lower.includes('issue') || lower.includes('مسئلہ')) {
      stepToEdit = STEPS.PROBLEM;
      collectedData.problem = '';
      collectedData.problemKey = '';
      attempts.problem = 0;
    } else if (lower.includes('location') || lower.includes('place') || lower.includes('مقام')) {
      stepToEdit = STEPS.LOCATION;
      collectedData.location = '';
      attempts.location = 0;
    } else if (lower.includes('model') || lower.includes('ماڈل')) {
      stepToEdit = STEPS.VEHICLE;
      subStepToEdit = SUBSTEPS.VEHICLE_MODEL;
      collectedData.vehicleModel = '';
      attempts.vehicleModel = 0;
    } else if (lower.includes('vehicle') || lower.includes('car') || lower.includes('type') || lower.includes('گاڑی')) {
      stepToEdit = STEPS.VEHICLE;
      subStepToEdit = SUBSTEPS.VEHICLE_TYPE;
      collectedData.vehicle = '';
      collectedData.vehicleType = '';
      collectedData.vehicleModel = '';
      attempts.vehicle = 0;
      attempts.vehicleType = 0;
      attempts.vehicleModel = 0;
    } else if (lower.includes('phone') || lower.includes('number') || lower.includes('فون')) {
      stepToEdit = STEPS.PHONE;
      collectedData.phone = '';
      attempts.phone = 0;
    }

    const stepDef = getStepDefinition(stepToEdit, subStepToEdit, lang, collectedData);
    const replyText = isUrdu ? `کوئی مسئلہ نہیں۔ ${stepDef.replyText}` : `No problem. ${stepDef.replyText}`;

    const nextState = {
      ...state,
      currentStep: stepToEdit,
      currentSubStep: subStepToEdit,
      collectedData,
      attempts,
      showFallback: false,
      fallbackType: null,
      offTopicCount,
      language: lang,
      intent: INTENTS.CORRECTION,
      extractedValue: null,
      validationResult: false,
      replyText,
      phoneticText: isUrdu ? `No problem. ${stepDef.phoneticText}` : replyText,
      quickReplies: stepDef.quickReplies,
      placeholder: stepDef.placeholder,
      editableChip: null,
      isEmergency: false,
      isSummary: false,
      isLocationPrompt: stepToEdit === STEPS.LOCATION,
      isCancel: false,
      isOffTopicLimit: false,
    };

    if (DEBUG) {
      assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
      console.log('[Wingman Voice Assistant - INPUT AFTER]', {
        step: nextState.currentStep,
        subStep: nextState.currentSubStep,
        rawTranscript: rawText,
        intent: nextState.intent,
        validationResult: false,
        attempts: { ...nextState.attempts },
        showFallback: false,
      });
    }
    return nextState;
  }

  // ── 5. VALIDATE AGAINST CURRENT STEP (REQUIREMENT 1 & 5) ──
  // Rule: Validator is derived directly from current step definition!
  const val = currentStepDef.validator(rawText, lang, collectedData);

  // ── CASE A: VALIDATION PASSED (REQUIREMENTS 1, 2, 3, 4, 5, 6, 7) ──
  if (val.isValid) {
    const valText = val.value;

    let nextStep = currentStep;
    let nextSubStep = null;
    let editableStep = currentStep;
    let editableLabel = '';

    // Step: PROBLEM
    if (currentStep === STEPS.PROBLEM) {
      collectedData.problem = valText;
      if (val.key) collectedData.problemKey = val.key;
      attempts.problem = 0;
      nextStep = STEPS.LOCATION;
      nextSubStep = null;
      attempts.location = 0;
      editableStep = 'problem';
      editableLabel = isUrdu ? `مسئلہ: ${valText} ✎` : `Problem: ${valText} ✎`;
    }
    // Step: LOCATION
    else if (currentStep === STEPS.LOCATION) {
      collectedData.location = valText;
      attempts.location = 0;
      nextStep = STEPS.VEHICLE;
      nextSubStep = SUBSTEPS.VEHICLE_TYPE;
      attempts.vehicle = 0;
      attempts.vehicleType = 0;
      editableStep = 'location';
      editableLabel = isUrdu ? `مقام: ${valText} ✎` : `Location: ${valText} ✎`;
    }
    // Step: VEHICLE (Sub-step: vehicleType)
    else if (currentStep === STEPS.VEHICLE && currentSubStep === SUBSTEPS.VEHICLE_TYPE) {
      const selectedType = val.value;
      const typeKey = val.type || selectedType.toLowerCase();
      collectedData.vehicleType = selectedType;
      // Requirement 6: If the user changes/selects type, clear the previously selected model
      collectedData.vehicleModel = '';
      attempts.vehicleType = 0;
      attempts.vehicle = 0;

      // Requirement 4: If form needs a model for this type, advance to vehicleModel.
      // Otherwise, skip vehicleModel and advance straight to next step (phone).
      const hasModels = typeHasModels(typeKey);
      if (hasModels) {
        nextStep = STEPS.VEHICLE;
        nextSubStep = SUBSTEPS.VEHICLE_MODEL;
        attempts.vehicleModel = 0;
        editableStep = 'vehicle';
        editableLabel = isUrdu ? `گاڑی: ${selectedType} ✎` : `Vehicle: ${selectedType} ✎`;
      } else {
        // Skip vehicleModel sub-step (e.g. Rickshaw) and go straight to phone!
        collectedData.vehicle = selectedType;
        nextStep = STEPS.PHONE;
        nextSubStep = null;
        attempts.phone = 0;
        editableStep = 'vehicle';
        editableLabel = isUrdu ? `گاڑی: ${selectedType} ✎` : `Vehicle: ${selectedType} ✎`;
      }
    }
    // Step: VEHICLE (Sub-step: vehicleModel)
    else if (currentStep === STEPS.VEHICLE && currentSubStep === SUBSTEPS.VEHICLE_MODEL) {
      const selectedModel = val.isSkipped ? '' : (val.model || val.value);
      collectedData.vehicleModel = selectedModel;

      // Requirement 7: The summary card must show the vehicle as "Car - [model]" (or just "Car" if skipped)
      if (selectedModel && selectedModel.toLowerCase() !== 'skip') {
        collectedData.vehicle = `${collectedData.vehicleType || 'Car'} - ${selectedModel}`;
      } else {
        collectedData.vehicle = collectedData.vehicleType || 'Car';
      }

      attempts.vehicleModel = 0;
      attempts.vehicle = 0;
      nextStep = STEPS.PHONE;
      nextSubStep = null;
      attempts.phone = 0;
      editableStep = 'vehicle';
      editableLabel = isUrdu ? `گاڑی: ${collectedData.vehicle} ✎` : `Vehicle: ${collectedData.vehicle} ✎`;
    }
    // Step: PHONE
    else if (currentStep === STEPS.PHONE) {
      collectedData.phone = valText;
      attempts.phone = 0;
      nextStep = STEPS.SUMMARY;
      nextSubStep = null;
      editableStep = 'phone';
      editableLabel = isUrdu ? `فون: ${valText} ✎` : `Phone: ${valText} ✎`;
    }
    // Step: SUMMARY
    else if (currentStep === STEPS.SUMMARY) {
      nextStep = STEPS.SUMMARY;
      nextSubStep = null;
      editableStep = 'summary';
      editableLabel = 'Confirmed';
    }

    // Step definition for next state (One source of truth)
    const nextStepDef = getStepDefinition(nextStep, nextSubStep, lang, collectedData);

    const nextState = {
      ...state,
      currentStep: nextStep,
      currentSubStep: nextSubStep,
      collectedData,
      attempts,
      showFallback: false, // CLEAR FALLBACK IMMEDIATELY
      fallbackType: null,
      offTopicCount, // preserved, does not block
      language: lang,
      intent: INTENTS.VALID_ANSWER,
      extractedValue: valText,
      validationResult: true,
      replyText: nextStepDef.replyText,
      phoneticText: nextStepDef.phoneticText,
      quickReplies: nextStepDef.quickReplies,
      placeholder: nextStepDef.placeholder,
      editableChip: {
        step: editableStep,
        label: editableLabel,
        value: valText,
      },
      isEmergency: false,
      isSummary: nextStep === STEPS.SUMMARY,
      isLocationPrompt: nextStep === STEPS.LOCATION,
      isCancel: false,
      isOffTopicLimit: false,
    };

    if (DEBUG) {
      // Requirement 8: On every step change, assert that chips shown belong to the step whose question is displayed
      assertStepChipsMatch(
        nextState.currentStep,
        nextState.currentSubStep,
        nextState.replyText,
        nextState.quickReplies,
        lang,
        nextState.collectedData
      );
      console.log('[Wingman Voice Assistant - INPUT AFTER]', {
        step: nextState.currentStep,
        subStep: nextState.currentSubStep,
        rawTranscript: rawText,
        intent: nextState.intent,
        validationResult: true,
        attempts: { ...nextState.attempts },
        showFallback: false,
        offTopicCount: nextState.offTopicCount,
        savedValues: { ...nextState.collectedData },
      });
    }

    return nextState;
  }

  // ── CASE B: VALIDATION FAILED ──
  // Check failure intent: Unclear, Off-topic, or Wrong answer type

  // B1. Unclear (Empty transcript, background noise, or low confidence)
  if (!rawText || rawText.length < 2 || isLowConfidence || /^(um|uh|er|ah|hmm|huh|noise)$/i.test(rawText)) {
    attempts[activeStepKey] = (attempts[activeStepKey] || 0) + 1;
    if (currentStep === STEPS.VEHICLE) attempts.vehicle = attempts[activeStepKey];

    const shouldShowFallback = attempts[activeStepKey] >= 2;

    let replyText = isUrdu
      ? 'معذرت، میں سمجھ نہیں سکا۔ کیا آپ دوبارہ کہہ سکتے ہیں؟'
      : "Sorry, I didn't catch that. Could you say it again?";
    let phoneticText = isUrdu
      ? 'Maazrat, main samajh nahi saka. Kya aap dobara keh saktay hain?'
      : replyText;

    if (shouldShowFallback) {
      replyText = isUrdu
        ? 'آئیے اسے دوسرے طریقے سے کرتے ہیں۔ براہ کرم نیچے دیے گئے آپشن میں سے انتخاب کریں یا براہ راست کال کریں۔'
        : "Let's do this another way. Please select an option below, type your details, or contact our dispatch team directly.";
      phoneticText = isUrdu
        ? 'Aayein ise doosray tareeqay se kartay hain. Option select karein ya call karein.'
        : replyText;
    }

    const nextState = {
      ...state,
      currentStep,
      currentSubStep,
      collectedData,
      attempts,
      showFallback: shouldShowFallback,
      fallbackType: shouldShowFallback ? 'chips' : null,
      offTopicCount,
      language: lang,
      intent: INTENTS.UNCLEAR,
      extractedValue: null,
      validationResult: false,
      replyText,
      phoneticText,
      quickReplies: currentStepDef.quickReplies,
      placeholder: currentStepDef.placeholder,
      editableChip: null,
      isEmergency: false,
      isSummary: currentStep === STEPS.SUMMARY,
      isLocationPrompt: currentStep === STEPS.LOCATION,
      isCancel: false,
      isOffTopicLimit: false,
    };

    if (DEBUG) {
      assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
      console.log('[Wingman Voice Assistant - INPUT AFTER]', {
        step: nextState.currentStep,
        subStep: nextState.currentSubStep,
        rawTranscript: rawText,
        intent: nextState.intent,
        validationResult: false,
        attempts: { ...nextState.attempts },
        showFallback: nextState.showFallback,
      });
    }

    return nextState;
  }

  // B2. Off-Topic (Completely unrelated queries)
  const isOffTopic =
    /(weather|joke|prime minister|president|recipe|cooking|music|song|movie|football|cricket|bitcoin|crypto|history|capital of|who are you|how old|are you real|موسم|لطیفہ|وزیر اعظم|کھانا|موسیقی|کرکٹ|تم کون ہو)/i.test(
      lower
    );

  if (isOffTopic) {
    offTopicCount += 1;

    // Requirement 11: Max 3 off-topic messages across session
    if (offTopicCount >= 3) {
      const cancelDef = getStepDefinition(STEPS.CANCEL, null, lang, collectedData);
      const replyText = isUrdu
        ? 'ہماری توجہ صرف روڈ سائیڈ سروس پر ہے۔ چونکہ ہم آگے نہیں بڑھ سکے، آپ ہمارے عملے سے براہ راست کال یا واٹس ایپ کے ذریعے رابطہ کر سکتے ہیں۔'
        : 'I can only assist with roadside assistance requests. Since we are unable to proceed, our 24/7 team is available directly via Call or WhatsApp.';
      const phoneticText = isUrdu
        ? 'Hamari tawajjah roadside service par hai. Aap direct call ya WhatsApp kar saktay hain.'
        : replyText;

      const nextState = {
        ...state,
        currentStep: STEPS.CANCEL,
        currentSubStep: null,
        collectedData,
        attempts,
        showFallback: true,
        fallbackType: 'contact',
        offTopicCount,
        language: lang,
        intent: INTENTS.OFF_TOPIC,
        extractedValue: null,
        validationResult: false,
        replyText,
        phoneticText,
        quickReplies: cancelDef.quickReplies,
        placeholder: cancelDef.placeholder,
        editableChip: null,
        isEmergency: false,
        isSummary: false,
        isLocationPrompt: false,
        isCancel: true,
        isOffTopicLimit: true,
      };

      if (DEBUG) {
        assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
        console.log('[Wingman Voice Assistant - INPUT AFTER]', {
          step: nextState.currentStep,
          subStep: nextState.currentSubStep,
          intent: nextState.intent,
          validationResult: false,
          attempts: { ...nextState.attempts },
          showFallback: true,
          offTopicCount,
        });
      }
      return nextState;
    }

    // Under off-topic limit: explain roadside focus, repeat current question without increasing step attempts
    const replyText = isUrdu
      ? `میں صرف گاڑی کی روڈ سائیڈ مدد کے لیے حاضر ہوں۔ ${currentStepDef.replyText}`
      : `I can only help with roadside assistance requests. ${currentStepDef.replyText}`;
    const phoneticText = isUrdu
      ? `Main sirf roadside assistance mein madad kar sakta hoon. ${currentStepDef.phoneticText}`
      : replyText;

    const nextState = {
      ...state,
      currentStep,
      currentSubStep,
      collectedData,
      attempts, // unchanged! Off-topic does not burn step attempts
      showFallback: false,
      fallbackType: null,
      offTopicCount,
      language: lang,
      intent: INTENTS.OFF_TOPIC,
      extractedValue: null,
      validationResult: false,
      replyText,
      phoneticText,
      quickReplies: currentStepDef.quickReplies,
      placeholder: currentStepDef.placeholder,
      editableChip: null,
      isEmergency: false,
      isSummary: currentStep === STEPS.SUMMARY,
      isLocationPrompt: currentStep === STEPS.LOCATION,
      isCancel: false,
      isOffTopicLimit: false,
    };

    if (DEBUG) {
      assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
      console.log('[Wingman Voice Assistant - INPUT AFTER]', {
        step: nextState.currentStep,
        subStep: nextState.currentSubStep,
        intent: nextState.intent,
        validationResult: false,
        attempts: { ...nextState.attempts },
        showFallback: false,
        offTopicCount,
      });
    }
    return nextState;
  }

  // B3. Wrong Answer Type for Current Step
  attempts[activeStepKey] = (attempts[activeStepKey] || 0) + 1;
  if (currentStep === STEPS.VEHICLE) attempts.vehicle = attempts[activeStepKey];

  // Fallback message appears only when attempts[activeStepKey] >= 2 AND latest answer failed
  const shouldShowFallback = attempts[activeStepKey] >= 2;

  let replyText = '';
  let phoneticText = '';

  if (shouldShowFallback) {
    replyText = isUrdu
      ? 'آئیے اسے دوسرے طریقے سے کرتے ہیں۔ براہ کرم نیچے دیے گئے آپشن میں سے انتخاب کریں یا براہ راست کال کریں۔'
      : "Let's do this another way. Please select an option below, type your details, or contact our dispatch team directly.";
    phoneticText = isUrdu
      ? 'Aayein ise doosray tareeqay se kartay hain. Option select karein ya call karein.'
      : replyText;
  } else {
    // Under retry limit: explain what is needed with an example and ask again
    const guidance = currentStepDef.wrongAnswerMessage;
    replyText = guidance;
    phoneticText = isUrdu ? `${guidance} ${currentStepDef.phoneticText}` : replyText;
  }

  const nextState = {
    ...state,
    currentStep,
    currentSubStep,
    collectedData,
    attempts,
    showFallback: shouldShowFallback,
    fallbackType: shouldShowFallback ? 'chips' : null,
    offTopicCount,
    language: lang,
    intent: INTENTS.WRONG_ANSWER_TYPE,
    extractedValue: null,
    validationResult: false,
    replyText,
    phoneticText,
    quickReplies: currentStepDef.quickReplies,
    placeholder: currentStepDef.placeholder,
    editableChip: null,
    isEmergency: false,
    isSummary: currentStep === STEPS.SUMMARY,
    isLocationPrompt: currentStep === STEPS.LOCATION,
    isCancel: false,
    isOffTopicLimit: false,
  };

  if (DEBUG) {
    assertStepChipsMatch(nextState.currentStep, nextState.currentSubStep, nextState.replyText, nextState.quickReplies, lang, nextState.collectedData);
    console.log('[Wingman Voice Assistant - INPUT AFTER]', {
      step: nextState.currentStep,
      subStep: nextState.currentSubStep,
      rawTranscript: rawText,
      intent: nextState.intent,
      validationResult: false,
      attempts: { ...nextState.attempts },
      showFallback: nextState.showFallback,
      offTopicCount,
    });
  }

  return nextState;
}

/* =========================================================================
 * BACKWARDS-COMPATIBLE SERVICE WRAPPER: getAssistantReply
 * ========================================================================= */

/**
 * Backwards-compatible service function that delegates to handleUserInput.
 */
export async function getAssistantReply(
  messages = [],
  language = 'en',
  currentData = {},
  options = {}
) {
  // Check offline connectivity in browser
  if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('OFFLINE_NO_INTERNET');
  }

  // Brief delay to mimic natural conversational processing (100ms - 180ms)
  await new Promise((resolve) => setTimeout(resolve, 140));

  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  const userText = lastUserMessage?.content?.trim() || '';

  // Construct current state from arguments
  const currentStep = options.currentStep || (currentData.problem ? (currentData.location ? (currentData.vehicle ? (currentData.phone ? STEPS.SUMMARY : STEPS.PHONE) : STEPS.VEHICLE) : STEPS.LOCATION) : STEPS.PROBLEM);
  const currentSubStep = options.currentSubStep !== undefined
    ? options.currentSubStep
    : (currentStep === STEPS.VEHICLE ? (currentData.vehicleType ? SUBSTEPS.VEHICLE_MODEL : SUBSTEPS.VEHICLE_TYPE) : null);

  const currentState = {
    currentStep,
    currentSubStep,
    collectedData: { ...currentData },
    attempts: { ...(options.attempts || options.sessionStats?.stepRetries || {}) },
    showFallback: !!options.showFallback,
    fallbackType: options.fallbackType || null,
    offTopicCount: options.offTopicCount || options.sessionStats?.offTopicCount || 0,
    language,
  };

  const nextState = handleUserInput(currentState, userText, {
    confidence: options.confidence,
    language,
    debug: options.debug,
  });

  // Provide sessionStats property for backwards compatibility with tests and callers
  return {
    ...nextState,
    nextStep: nextState.currentStep,
    nextSubStep: nextState.currentSubStep,
    sessionStats: {
      stepRetries: { ...nextState.attempts },
      unclearCount: 0,
      offTopicCount: nextState.offTopicCount,
      failedAttemptsTotal: Object.values(nextState.attempts).reduce((a, b) => a + b, 0),
    },
  };
}
