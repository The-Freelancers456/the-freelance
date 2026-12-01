// Backend address. Set VITE_API_URL in Vercel; local development uses port 4000.
export const API_URL = (
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:4000' : '')
).replace(/\/$/, '')
