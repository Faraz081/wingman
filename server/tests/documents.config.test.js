// Mechanic documents per country: the config itself (no database, no HTTP).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  ALL_DOCUMENT_TYPES, DOCUMENTS_BY_COUNTRY, COUNTRIES, DEFAULT_COUNTRY, documentTypesFor,
} from '../config/documents.js'
import { isComplete } from '../documents.js'

const rowsOf = (...types) => types.map((doc_type) => ({ doc_type }))

// 1
test('ALL_DOCUMENT_TYPES matches the doc_type CHECK of migration 016 exactly', () => {
  const sql = fs.readFileSync(new URL('../db/migrations/016_mechanic_document_countries.sql', import.meta.url), 'utf8')
  const check = sql.match(/ADD CONSTRAINT mechanic_documents_doc_type_check\s+CHECK \(doc_type IN \(([\s\S]*?)\)\);/)
  assert.ok(check, 'doc_type CHECK found in migration 016')
  const inMigration = [...check[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
  assert.deepEqual([...ALL_DOCUMENT_TYPES].sort(), inMigration.sort())
  assert.equal(new Set(ALL_DOCUMENT_TYPES).size, ALL_DOCUMENT_TYPES.length, 'no duplicates')
})

// 2
test('every country list only uses known types, once, with a label and a required flag', () => {
  for (const [country, list] of Object.entries(DOCUMENTS_BY_COUNTRY)) {
    const types = list.map((d) => d.type)
    assert.equal(new Set(types).size, types.length, `${country}: no duplicates`)
    for (const d of list) {
      assert.ok(ALL_DOCUMENT_TYPES.includes(d.type), `${country}: ${d.type} is allowed by the database`)
      assert.equal(typeof d.label, 'string')
      assert.ok(d.label.trim().length > 0, `${country}: ${d.type} has a label`)
      assert.equal(typeof d.required, 'boolean')
    }
  }
})

// 3
test('PK keeps today\'s three documents; US needs licence front/back and registration', () => {
  assert.deepEqual(DOCUMENTS_BY_COUNTRY.PK, [
    { type: 'cnic_front', label: 'CNIC (front)', required: true },
    { type: 'cnic_back', label: 'CNIC (back)', required: true },
    { type: 'character_certificate', label: 'Character certificate', required: true },
  ])
  assert.deepEqual(
    DOCUMENTS_BY_COUNTRY.US.filter((d) => d.required).map((d) => d.type),
    ['drivers_license_front', 'drivers_license_back', 'vehicle_registration']
  )
  // Planned for later, not offered now
  const usTypes = DOCUMENTS_BY_COUNTRY.US.map((d) => d.type)
  assert.ok(!usTypes.includes('insurance_certificate'))
  assert.ok(!usTypes.includes('towing_license'))
})

// 4
test('supported countries: PK and US, uppercase, each with at least one required document', () => {
  assert.deepEqual([...COUNTRIES].sort(), ['PK', 'US'])
  assert.equal(DEFAULT_COUNTRY, 'PK')
  for (const country of COUNTRIES) {
    assert.match(country, /^[A-Z]{2}$/)
    assert.ok(documentTypesFor(country).some((d) => d.required), `${country} has a required document`)
  }
})

// 5
test('isComplete: all required types of THAT country; never true for a country without a list', () => {
  assert.equal(isComplete(rowsOf('drivers_license_front', 'drivers_license_back', 'vehicle_registration'), 'US'), true)
  assert.equal(isComplete(rowsOf('drivers_license_front', 'drivers_license_back'), 'US'), false)
  assert.equal(isComplete(rowsOf('cnic_front', 'cnic_back', 'character_certificate'), 'US'), false)
  assert.equal(isComplete(rowsOf('cnic_front', 'cnic_back', 'character_certificate'), 'PK'), true)

  // Empty list → "every required type uploaded" would be true for zero documents. Must be false.
  assert.deepEqual(documentTypesFor('SA'), [])
  assert.equal(isComplete([], 'SA'), false)
  assert.equal(isComplete([], undefined), false)
})
