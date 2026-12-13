import { useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

// Loads the logged-in user's profile and lets the page save changes.
export default function useProfile() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/users/me')
      .then((data) => !cancelled && setProfile(data.user))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  // fields: { fullName, phone, city, iceContactName, iceContactPhone }
  // returns { ok: true/false, message }
  const saveProfile = async (fields) => {
    setSaving(true)
    try {
      const data = await apiFetch('/api/users/me', { method: 'PATCH', body: fields })
      setProfile(data.user)

      // Keep the saved user (used by Navbar/sidebar) in sync
      try {
        const stored = JSON.parse(localStorage.getItem('user')) || {}
        localStorage.setItem('user', JSON.stringify({ ...stored, ...data.user }))
      } catch {
        /* ignore */
      }

      return { ok: true, message: data.message || 'Profile updated' }
    } catch (err) {
      return { ok: false, message: err.message }
    } finally {
      setSaving(false)
    }
  }

  return { profile, loading, error, saving, saveProfile }
}