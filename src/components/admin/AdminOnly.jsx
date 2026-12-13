import useCurrentUser from '../../hooks/useCurrentUser'

// Shows its children only to a logged-in admin (role confirmed by /api/auth/me).
// Others are sent away by useCurrentUser: to /login?next=..., or to their own dashboard.
// This only HIDES screens. The real protection is the backend admin guard on /api/admin.
export default function AdminOnly({ children }) {
  const { user, loading } = useCurrentUser({ requiredRole: 'admin' })
  if (loading || user?.role !== 'admin') {
    return (
      <div
        role="status"
        style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#060a12', color: '#CBD5E1' }}
      >
        Checking access…
      </div>
    )
  }
  return children
}
