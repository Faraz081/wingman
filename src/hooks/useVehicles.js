import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

// Loads the logged-in user's vehicles and provides add/edit/delete actions.
// Every action returns { ok: true/false, message }.
export default function useVehicles() {
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const data = await apiFetch('/api/vehicles')
      setVehicles(data.vehicles)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

   useEffect(() => {
    let cancelled = false
    apiFetch('/api/vehicles')
      .then((data) => { if (!cancelled) { setVehicles(data.vehicles); setError('') } })
      .catch((err) => { if (!cancelled) setError(err.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  // Runs an API call, then reloads the list (defaults may have changed)
  const run = async (request) => {
    try {
      const data = await request()
      await refresh()
      return { ok: true, message: data.message || 'Done' }
    } catch (err) {
      return { ok: false, message: err.message }
    }
  }

  const addVehicle = (fields) =>
    run(() => apiFetch('/api/vehicles', { method: 'POST', body: fields }))

  const updateVehicle = (id, fields) =>
    run(() => apiFetch(`/api/vehicles/${id}`, { method: 'PATCH', body: fields }))

  const deleteVehicle = (id) =>
    run(() => apiFetch(`/api/vehicles/${id}`, { method: 'DELETE' }))

  const setDefaultVehicle = (id) => updateVehicle(id, { isDefault: true })

  return {
    vehicles,
    loading,
    error,
    refresh,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    setDefaultVehicle,
  }
}