// Runs BEFORE any test file (via --import). Refuses to touch the live database.
import fs from 'node:fs'
import dotenv from 'dotenv'

const MAIN_DB_HOST = 'ep-quiet-boat-b3fygde8' // Neon main branch, used by the live app

let host = ''
try {
  host = new URL(process.env.DATABASE_URL || '').hostname
} catch {
  // invalid URL → host stays empty
}

if (!host) {
  console.error('\n✖ Tests need server/.env.test with the TEST branch DATABASE_URL.\n')
  process.exit(1)
}
if (host.startsWith(MAIN_DB_HOST)) {
  console.error(`\n✖ REFUSING TO RUN: DATABASE_URL points to the MAIN (live) database: ${host}\n`)
  process.exit(1)
}

// Photo tests upload and delete real files. Each Neon branch has its own storage,
// and bucket names repeat, so compare the ENDPOINT host with the live one in server/.env.
// Nothing from server/.env is ever printed.
if (process.env.STORAGE_ENDPOINT) {
  let liveEndpoint = ''
  try {
    const liveEnv = dotenv.parse(fs.readFileSync(new URL('../../.env', import.meta.url)))
    liveEndpoint = liveEnv.STORAGE_ENDPOINT || ''
  } catch {
    // no server/.env → nothing live to compare with
  }
  if (liveEndpoint) {
    let same = true // can't compare → refuse, to be safe
    try {
      same = new URL(liveEndpoint).hostname === new URL(process.env.STORAGE_ENDPOINT).hostname
    } catch {
      // invalid URL in one of the files
    }
    if (same) {
      console.error('\n✖ REFUSING TO RUN: STORAGE_ENDPOINT in .env.test is the live storage (or could not be checked).\n')
      process.exit(1)
    }
  }
}

process.env.NODE_ENV = 'test'
