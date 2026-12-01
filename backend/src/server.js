import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Load backend/.env for local use; hosting platforms set these variables directly
const envFile = fileURLToPath(new URL('../.env', import.meta.url))
if (existsSync(envFile)) process.loadEnvFile(envFile)

const { ADMIN_PASSWORD = '', ALLOWED_ORIGINS = 'http://localhost:5173', PORT = 4000 } = process.env
if (ADMIN_PASSWORD.length < 16) throw new Error('ADMIN_PASSWORD must be at least 16 characters')

const { initDb } = await import('./db.js')
const { createApp } = await import('./app.js')

await initDb()

const allowedOrigins = ALLOWED_ORIGINS.split(',').map((o) => o.trim().replace(/\/$/, ''))
createApp({ adminPassword: ADMIN_PASSWORD, allowedOrigins }).listen(PORT, () =>
  console.log(`API listening on port ${PORT}`)
)
