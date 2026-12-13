// Mechanic verification documents per country. Change them only here.
// ALL_DOCUMENT_TYPES = every type the database allows (migration 016's CHECK).
// Offering a planned type later = add it to a country list below (no migration).
export const ALL_DOCUMENT_TYPES = Object.freeze([
  'cnic_front', 'cnic_back', 'character_certificate', // PK
  'drivers_license_front', 'drivers_license_back', 'vehicle_registration', // US
  'insurance_certificate', 'towing_license', // US, planned (not offered yet)
])

export const DOCUMENTS_BY_COUNTRY = Object.freeze({
  PK: Object.freeze([
    { type: 'cnic_front', label: 'CNIC (front)', required: true },
    { type: 'cnic_back', label: 'CNIC (back)', required: true },
    { type: 'character_certificate', label: 'Character certificate', required: true },
  ]),
  US: Object.freeze([
    { type: 'drivers_license_front', label: "Driver's license (front)", required: true },
    { type: 'drivers_license_back', label: "Driver's license (back)", required: true },
    { type: 'vehicle_registration', label: 'Vehicle registration', required: true },
    // Later: { type: 'insurance_certificate', label: 'Insurance certificate', required: false },
    // Later: towing_license — towing providers only (rule still to be decided)
  ]),
})

// Only countries WITH a document list can be chosen at signup
export const COUNTRIES = Object.freeze(Object.keys(DOCUMENTS_BY_COUNTRY))
export const DEFAULT_COUNTRY = 'PK' // signup without a country (decision: Pakistan for now)

// The list for one country; [] for an unknown one.
// Object.hasOwn: a value like 'constructor' must not reach Object.prototype.
export const documentTypesFor = (country) =>
  Object.hasOwn(DOCUMENTS_BY_COUNTRY, country) ? DOCUMENTS_BY_COUNTRY[country] : []
