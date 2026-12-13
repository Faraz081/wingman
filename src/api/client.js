import { API_URL } from '../config'
import { getToken } from '../hooks/useCurrentUser'

// Calls our backend with the login token attached.
// Returns the JSON data, or throws an Error with the backend's message.
export async function apiFetch(path, { method = 'GET', body } = {}) {
  const token = getToken()

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const error = new Error(data.message || 'Something went wrong')
    error.status = res.status
    throw error
  }

  return data
}

// Sends files (multipart/form-data) with the login token attached.
// No Content-Type header on purpose: the browser sets it itself,
// including the "boundary" that separates the parts.
// Same result as apiFetch: the JSON data, or an Error with the backend's message.
export async function apiUpload(path, { method = 'POST', formData }) {
  const token = getToken()

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const error = new Error(data.message || 'Something went wrong')
    error.status = res.status
    throw error
  }

  return data
}