import { useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

// Loads the list of active Wingman services
export default function useServices() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/services')
      .then((data) => {
        if (!cancelled) setServices(data.services)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { services, loading, error }
}