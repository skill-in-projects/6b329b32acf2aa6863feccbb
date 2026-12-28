// Calls the backend. Every request goes through here so the "resting" answer is handled in one place.
const BASE_URL = (window.CONFIG?.API_URL ?? '').replace(/\/$/, '')

export async function api(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await response.json().catch(() => ({}))

  if (response.status === 503 && data.code === 'database_resting') {
    window.dispatchEvent(new Event('app-resting'))
  }
  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong. Try again.')
    error.code = data.code
    throw error
  }
  return data
}

export function sendJson(path, method, body) {
  return api(path, { method, body: JSON.stringify(body) })
}
