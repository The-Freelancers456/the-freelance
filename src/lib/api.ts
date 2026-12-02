// Backend address. Set VITE_API_URL in Vercel; local development uses port 4000.
export const API_URL = (
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : '')
).replace(/\/$/, '')

// Render's free tier sleeps when idle. Ping the backend as soon as the site opens
// so it is already awake by the time a visitor submits the form.
export function wakeBackend() {
  if (!API_URL) return
  fetch(`${API_URL}/api/health`, { cache: 'no-store' }).catch(() => {})
}
