// PKR 1,800
export function formatPKR(amount) {
  if (amount === null || amount === undefined) return '—'
  return `PKR ${Number(amount).toLocaleString('en-US')}`
}

// Oct 14, 2026
export function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// Oct 14, 2026 • 2:12 PM
export function formatDateTime(iso) {
  if (!iso) return '—'
  const time = new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return `${formatDate(iso)} • ${time}`
}

// Friendly text for each request status
export const STATUS_LABELS = {
  pending: 'Finding a mechanic',
  accepted: 'Mechanic assigned',
  en_route: 'Mechanic en route',
  arrived: 'Mechanic arrived',
  in_progress: 'Repair in progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}