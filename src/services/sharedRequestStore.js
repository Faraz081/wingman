/**
 * Wingman Shared Request Store
 *
 * Manages confirmed request state between the AI Voice Assistant and the GetHelp form.
 * Supports in-memory caching + sessionStorage persistence (with try/catch safety).
 */

const STORAGE_KEY = 'wingman_assistant_request';

// In-memory store
let memoryStore = null;

// Pakistani landmark/highway coordinate database for offline/voice matching
const PAKISTAN_LOCATION_COORDS = [
  { keywords: ['lahore ring road', 'dha phase 5', 'dha'], coords: { lat: 31.4722, lng: 74.3789 } },
  { keywords: ['m2', 'motorway m2', 'motorway', 'bhera', 'exit 12'], coords: { lat: 32.4811, lng: 72.9038 } },
  { keywords: ['islamabad expressway', 'faizabad', 'srinagar highway', 'kashmir highway'], coords: { lat: 33.6631, lng: 73.0858 } },
  { keywords: ['shahrah-e-faisal', 'karachi airport', 'clifton', 'defence karachi'], coords: { lat: 24.8716, lng: 67.0674 } },
  { keywords: ['gulberg', 'main boulevard', 'mall road', 'jail road', 'ferozepur road'], coords: { lat: 31.5204, lng: 74.3587 } },
  { keywords: ['blue area', 'f-6', 'f-7', 'f-8', 'f-10', 'f-11', 'g-11', 'i-8'], coords: { lat: 33.7103, lng: 73.0672 } },
  { keywords: ['lahore'], coords: { lat: 31.5204, lng: 74.3587 } },
  { keywords: ['islamabad'], coords: { lat: 33.6844, lng: 73.0479 } },
  { keywords: ['rawalpindi', 'saddar'], coords: { lat: 33.5651, lng: 73.0169 } },
  { keywords: ['karachi'], coords: { lat: 24.8607, lng: 67.0011 } },
  { keywords: ['faisalabad'], coords: { lat: 31.4504, lng: 73.1350 } },
  { keywords: ['multan'], coords: { lat: 30.1575, lng: 71.5249 } },
  { keywords: ['peshawar'], coords: { lat: 34.0151, lng: 71.5249 } },
  { keywords: ['quetta'], coords: { lat: 30.1798, lng: 66.9750 } },
  { keywords: ['sialkot'], coords: { lat: 32.4945, lng: 74.5229 } },
  { keywords: ['gujranwala'], coords: { lat: 32.1877, lng: 74.1945 } },
];

/**
 * Extracts numeric or landmark coordinates from text or existing coordinates.
 */
export function extractCoordinates(locationText, existingCoords = null) {
  if (
    existingCoords &&
    typeof existingCoords.lat === 'number' &&
    typeof existingCoords.lng === 'number' &&
    Number.isFinite(existingCoords.lat) &&
    Number.isFinite(existingCoords.lng)
  ) {
    return {
      lat: Number(existingCoords.lat.toFixed(6)),
      lng: Number(existingCoords.lng.toFixed(6)),
    };
  }

  if (!locationText || typeof locationText !== 'string') {
    return null;
  }

  const text = locationText.trim();

  // 1. Check for decimal coordinates pattern e.g. "31.4722, 74.3789" or "31.4722° N, 74.3789° E"
  const dmsMatch = text.match(/(\d+\.\d{3,})\s*°?\s*([ns])?[\s,]+(\d+\.\d{3,})\s*°?\s*([ew])?/i);
  if (dmsMatch) {
    let lat = parseFloat(dmsMatch[1]);
    let lng = parseFloat(dmsMatch[3]);
    if (dmsMatch[2] && dmsMatch[2].toLowerCase() === 's') lat = -lat;
    if (dmsMatch[4] && dmsMatch[4].toLowerCase() === 'w') lng = -lng;
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    }
  }

  // 2. Check against known Pakistani highway and city locations
  const lower = text.toLowerCase();
  for (const item of PAKISTAN_LOCATION_COORDS) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return { ...item.coords };
    }
  }

  return null;
}

/**
 * Maps problem key / issue text to valid GetHelp service slug.
 */
export function mapProblemToServiceSlug(problemKey, problemText) {
  if (problemKey) {
    const k = problemKey.toLowerCase();
    if (k === 'flat_tire') return 'flat_tire';
    if (k === 'battery') return 'battery_jumpstart';
    if (k === 'towing') return 'towing';
    if (k === 'fuel') return 'emergency_fuel';
    if (k === 'lockout') return 'lockout';
    if (k === 'engine') return 'engine_trouble';
    if (k === 'accident') return 'accident';
  }

  if (problemText) {
    const lower = problemText.toLowerCase();
    if (lower.includes('tire') || lower.includes('tyre') || lower.includes('puncture') || lower.includes('ٹائر')) return 'flat_tire';
    if (lower.includes('battery') || lower.includes('بیٹری')) return 'battery_jumpstart';
    if (lower.includes('tow') || lower.includes('ٹوئنگ')) return 'towing';
    if (lower.includes('fuel') || lower.includes('petrol') || lower.includes('diesel') || lower.includes('تیل') || lower.includes('فیول')) return 'emergency_fuel';
    if (lower.includes('lock') || lower.includes('key') || lower.includes('لاک') || lower.includes('چابی')) return 'lockout';
    if (lower.includes('engine') || lower.includes('انجن')) return 'engine_trouble';
    if (lower.includes('accident') || lower.includes('crash') || lower.includes('حادثہ')) return 'accident';
  }

  return 'flat_tire';
}

/**
 * Parses vehicle category, make, and model from assistant collected strings.
 */
export function parseVehicleDetails(vehicleText, vehicleTypeRaw, vehicleModelRaw) {
  const normType = (vehicleTypeRaw || '').toLowerCase();
  let vehicleType = 'car';
  if (normType.includes('bike') || normType.includes('motorcycle') || normType.includes('موٹر سائیکل') || normType.includes('بائیک')) {
    vehicleType = 'motorcycle';
  } else if (normType.includes('van') || normType.includes('وین')) {
    vehicleType = 'van';
  } else if (normType.includes('truck') || normType.includes('ٹرک')) {
    vehicleType = 'truck';
  } else if (normType.includes('suv') || normType.includes('جیپ')) {
    vehicleType = 'suv';
  } else if (normType.includes('pickup')) {
    vehicleType = 'pickup';
  }

  let modelStr = (vehicleModelRaw || '').trim();
  let fullStr = (vehicleText || '').trim();

  // If vehicle is formatted as "Car - Toyota Corolla"
  if (fullStr.includes(' - ')) {
    const parts = fullStr.split(' - ');
    if (!modelStr) modelStr = parts[1].trim();
  }

  let make = '';
  let model = '';

  const knownMakes = ['Toyota', 'Honda', 'Suzuki', 'Hyundai', 'Yamaha', 'Master', 'Hino', 'Isuzu', 'Kia', 'Daihatsu', 'FAW', 'Changan', 'MG', 'Nissan', 'Mitsubishi'];

  if (modelStr && modelStr.toLowerCase() !== 'skip' && modelStr.toLowerCase() !== 'other' && modelStr.toLowerCase() !== 'چھوڑیں' && modelStr.toLowerCase() !== 'دیگر') {
    const matchedMake = knownMakes.find((m) => modelStr.toLowerCase().startsWith(m.toLowerCase()));
    if (matchedMake) {
      make = matchedMake;
      model = modelStr.slice(matchedMake.length).trim() || modelStr;
    } else {
      const words = modelStr.split(/\s+/);
      if (words.length > 1) {
        make = words[0];
        model = words.slice(1).join(' ');
      } else {
        if (/corolla|yaris|prius|aqua|passo|vitz|camry|fortuner|hilux|prado/i.test(modelStr)) {
          make = 'Toyota';
          model = modelStr;
        } else if (/civic|city|br-v|brv|cr-v|crv|accord/i.test(modelStr)) {
          make = 'Honda';
          model = modelStr;
        } else if (/alto|cultus|mehran|wagonr|wagon r|swift|bolan|every|carry/i.test(modelStr)) {
          make = 'Suzuki';
          model = modelStr;
        } else if (/cd 70|cd70|cg 125|cg125|pridor/i.test(modelStr)) {
          make = 'Honda';
          model = modelStr;
        } else if (/ybr/i.test(modelStr)) {
          make = 'Yamaha';
          model = modelStr;
        } else if (/shehzore|shahzore/i.test(modelStr)) {
          make = 'Hyundai';
          model = modelStr;
        } else {
          make = vehicleTypeRaw || 'Standard';
          model = modelStr;
        }
      }
    }
  } else {
    // Model was skipped or "Other"
    make = vehicleTypeRaw || 'Standard';
    model = modelStr && modelStr.toLowerCase() !== 'skip' && modelStr.toLowerCase() !== 'چھوڑیں' ? modelStr : 'Standard';
  }

  return {
    make: make.trim() || 'Vehicle',
    model: model.trim() || 'Standard',
    year: '',
    color: '',
    plateNumber: '',
    vehicleType,
  };
}

/**
 * Builds the complete shared request data payload using GetHelp's exact field names and values.
 */
export function buildSharedRequestData(collectedData = {}, options = {}) {
  const serviceSlug = mapProblemToServiceSlug(collectedData.problemKey, collectedData.problem);
  const locationText = (collectedData.location || '').trim();
  const coords = extractCoordinates(locationText, collectedData.coords || options.coords);
  const manualVehicle = parseVehicleDetails(collectedData.vehicle, collectedData.vehicleType, collectedData.vehicleModel);
  const urgency = options.urgency || (collectedData.problemKey === 'accident' ? 'high' : 'normal');
  const phone = (collectedData.phone || '').trim();
  const notes = phone ? `Contact: ${phone}` : '';

  // Safety check: determine target starting step
  let targetStep = 5;
  if (!serviceSlug) {
    targetStep = 1;
  } else if (!locationText || locationText.length < 3 || !coords) {
    targetStep = 2; // Location text or coordinates missing -> open step 2
  } else if (!manualVehicle.make || !manualVehicle.model) {
    targetStep = 3; // Vehicle missing -> open step 3
  }

  return {
    selectedSlug: serviceSlug,
    locationText,
    coords,
    vehicleChoice: 'manual',
    manualVehicle,
    vehicleSummary: collectedData.vehicle || `${manualVehicle.make} ${manualVehicle.model}`,
    urgency,
    phone,
    notes,
    spareTire: 'yes-trunk',
    affectedTire: 'Front Right',
    currentStep: targetStep,
    requestCode: 'WM-' + Math.floor(100000 + Math.random() * 900000),
    isFromAssistant: true,
    timestamp: Date.now(),
  };
}

/**
 * Shared Request Store (memory store + sessionStorage inside try/catch).
 */
export const sharedRequestStore = {
  get() {
    if (memoryStore) return memoryStore;
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const item = window.sessionStorage.getItem(STORAGE_KEY);
        if (item) {
          memoryStore = JSON.parse(item);
          return memoryStore;
        }
      }
    } catch (e) {
      console.warn('[sharedRequestStore] Error reading sessionStorage:', e);
    }
    return null;
  },

  set(data) {
    memoryStore = { ...data };
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) {
      console.warn('[sharedRequestStore] Error writing to sessionStorage:', e);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('wingman:assistant-request-updated', { detail: data })
      );
    }
  },

  clear() {
    memoryStore = null;
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.warn('[sharedRequestStore] Error clearing sessionStorage:', e);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('wingman:assistant-request-cleared'));
    }
  },

  clearStep() {
    const current = this.get();
    if (current && current.currentStep) {
      const updated = { ...current, currentStep: null };
      memoryStore = updated;
      try {
        if (typeof window !== 'undefined' && window.sessionStorage) {
          window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        }
      } catch (e) {
        console.warn('[sharedRequestStore] Error updating sessionStorage:', e);
      }
    }
  },
};
