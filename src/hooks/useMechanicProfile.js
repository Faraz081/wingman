// src/hooks/useMechanicProfile.js
// Loads and saves the logged-in mechanic's profile.
import { useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

export default function useMechanicProfile() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')

  // Load once
  useEffect(() => {
    let cancelled = false
    apiFetch('/api/mechanics/me')
      .then((data) => {
        if (!cancelled) setProfile(data.mechanic)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Save the profile form.
  // Name + phone live in "users" (PATCH /api/users/me),
  // everything else in "mechanics" (PATCH /api/mechanics/me).
  const saveProfile = async ({ fullName, phone, ...mechanicFields }) => {
    if (fullName !== undefined || phone !== undefined) {
      await apiFetch('/api/users/me', { method: 'PATCH', body: { fullName, phone } })
    }
    const data = await apiFetch('/api/mechanics/me', { method: 'PATCH', body: mechanicFields })
    setProfile(data.mechanic)
    return data.mechanic
  }

  // Save the full tools list (add / remove)
  const saveTools = async (tools) => {
    const data = await apiFetch('/api/mechanics/me', { method: 'PATCH', body: { tools } })
    setProfile(data.mechanic)
    return data.mechanic
  }

  return { profile, error, saveProfile, saveTools }
}