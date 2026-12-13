// Business rules shared by the mechanic job queue and real-time notifications.
// Change them ONLY here, so "who sees a job" and "who is notified" never drift apart.

// A mechanic's GPS position counts as current only if updated within this time
export const LOCATION_FRESH_MINUTES = 15

// A mechanic with a request in one of these statuses is busy
export const ACTIVE_JOB_STATUSES = ['accepted', 'en_route', 'arrived', 'in_progress']