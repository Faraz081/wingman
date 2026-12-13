import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_URL } from '../config'
import { useRegion } from '../region/RegionContext'
import { disconnectSocket } from '../realtime/socket'

// Where the browser is now, e.g. "/admin/mechanics/12?x=1" → login can bring the user back.
// Read at call time (not from useLocation) so the user is NOT reloaded on every navigation.
function currentPath() {
  return window.location.pathname + window.location.search
}

function loginPath(next) {
  return next ? `/login?next=${encodeURIComponent(next)}` : '/login'
}

export function getToken() {
  return localStorage.getItem('token') || sessionStorage.getItem('token')
}

// Which dashboard belongs to which role
export function dashboardPathFor(role, link) {
  const resolve = link || ((p) => p)
  if (role === 'admin') return resolve('/admin')
  return role === 'mechanic' ? resolve('/mechanic-dashboard') : resolve('/dashboard')
}

// Clears everything about the logged-in user and goes to the login page.
// Optional next: the page to return to after logging in again.
export function logout(navigate, link, next) {
  disconnectSocket() // the next person on this browser must not reuse this live connection
  ;['token', 'user', 'isLoggedIn', 'userRole'].forEach((key) => {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  })
  const resolve = link || ((p) => p)
  navigate(resolve(loginPath(next)), { replace: true })
}

// Returns the real logged-in user. Sends logged-out users to /login.
// Optional: useCurrentUser({ requiredRole: 'mechanic' }) sends users with a
// different role to their own dashboard.
export default function useCurrentUser({ requiredRole } = {}) {
  const navigate = useNavigate()
  const { link } = useRegion()

  // Show the saved user immediately, then refresh from the server
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user'))
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0) // bump → load the user again (refresh())

  // Load / refresh the user from the server
  useEffect(() => {
    const token = getToken()
    if (!token) {
      navigate(link(loginPath(currentPath())), { replace: true })
      return
    }

    let cancelled = false

    fetch(`${API_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (res.status === 401 || res.status === 404) {
          logout(navigate, link, currentPath()) // token expired or user deleted
          return
        }
        if (!res.ok) throw new Error('Could not load user')
        const data = await res.json()
        if (!cancelled) {
          setUser(data.user)
          localStorage.setItem('user', JSON.stringify(data.user))
          localStorage.setItem('userRole', data.user.role || 'customer')
        }
      })
      .catch(() => {
        // Network problem → keep showing the saved user
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [navigate, link, version])

  // e.g. after a live 'mechanic:verification' event
  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  // Wrong dashboard for this role → go to the right one
  const userRole = user?.role || 'customer'
  useEffect(() => {
    if (!user || !requiredRole) return
    if (userRole !== requiredRole) {
      navigate(dashboardPathFor(userRole, link), { replace: true })
    }
  }, [user, userRole, requiredRole, navigate, link])

  return { user, loading, refresh }
}