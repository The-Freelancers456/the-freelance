import pg from 'pg'

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL is not set')

// Render's external hostnames require TLS. Its internal hostnames have no dot.
const isExternal = new URL(connectionString).hostname.includes('.')

export const pool = new pg.Pool({
  connectionString,
  ssl: isExternal ? true : false,
  max: 5,
  connectionTimeoutMillis: 15000,
})

pool.on('error', (err) => console.error('Database pool error:', err.message))

export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS project_inquiries (
      id          SERIAL PRIMARY KEY,
      name        VARCHAR(120)  NOT NULL,
      email       VARCHAR(200)  NOT NULL,
      phone       VARCHAR(30)   NOT NULL,
      category    VARCHAR(100)  NOT NULL,
      description VARCHAR(3000) NOT NULL,
      created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
    )
  `)
}
