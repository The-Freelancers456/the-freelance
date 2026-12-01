import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { pool } from './db.js'

// Field name -> maximum length (matches the database columns)
const FIELDS = { name: 120, email: 200, phone: 30, category: 100, description: 3000 }

const sha256 = (value) => crypto.createHash('sha256').update(value).digest()

export function createApp({ adminPassword, allowedOrigins }) {
  const app = express()
  app.set('trust proxy', 1) // so rate limits see the visitor's IP behind Render's proxy
  app.use(cors({ origin: allowedOrigins }))
  app.use(express.json({ limit: '20kb' }))

  const limiter = (limit, options = {}) =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests. Please try again later.' },
      ...options,
    })

  function requireAdmin(req, res, next) {
    const token = (req.get('authorization') || '').replace(/^Bearer /, '')
    // Compare hashes in constant time so the password can't be guessed by timing
    if (!crypto.timingSafeEqual(sha256(token), sha256(adminPassword))) {
      return res.status(401).json({ error: 'Wrong admin password.' })
    }
    next()
  }

  // Shared by all admin routes. Only failed attempts count, to slow down password guessing.
  const adminLimiter = limiter(10, { skipSuccessfulRequests: true })

  app.get('/api/health', (_req, res) => res.json({ ok: true }))

  // Public: save a "Start Your Project" submission
  app.post('/api/inquiries', limiter(10), async (req, res, next) => {
    try {
      const values = []
      for (const [field, max] of Object.entries(FIELDS)) {
        const raw = req.body?.[field]
        const value = typeof raw === 'string' ? raw.trim() : ''
        if (!value || value.length > max || value.includes('\0')) {
          return res.status(400).json({ error: `Please check the ${field} field.` })
        }
        values.push(value)
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values[1])) {
        return res.status(400).json({ error: 'Please check the email field.' })
      }

      const { rows } = await pool.query(
        `INSERT INTO project_inquiries (name, email, phone, category, description)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        values
      )
      res.status(201).json({ id: rows[0].id })
    } catch (err) {
      next(err)
    }
  })

  // Admin only: list submissions, newest first
  app.get(
    '/api/inquiries',
    adminLimiter,
    requireAdmin,
    async (_req, res, next) => {
      try {
        const { rows } = await pool.query(
          `SELECT id, name, email, phone, category, description, created_at
           FROM project_inquiries ORDER BY created_at DESC, id DESC LIMIT 1000`
        )
        res.set('Cache-Control', 'no-store').json({ inquiries: rows })
      } catch (err) {
        next(err)
      }
    }
  )

  // Admin only: permanently delete the listed submissions (one or many).
  // There is deliberately no "delete everything" request, so entries the admin
  // has not loaded can't be removed.
  app.post('/api/inquiries/delete', adminLimiter, requireAdmin, async (req, res, next) => {
    try {
      const ids = req.body?.ids
      const isId = (id) => Number.isInteger(id) && id > 0 && id <= 2147483647
      if (!Array.isArray(ids) || !ids.length || ids.length > 1000 || !ids.every(isId)) {
        return res.status(400).json({ error: 'Invalid list of entries.' })
      }
      const { rowCount } = await pool.query(
        'DELETE FROM project_inquiries WHERE id = ANY($1::int[])',
        [ids]
      )
      res.json({ deleted: rowCount })
    } catch (err) {
      next(err)
    }
  })

  app.use((err, _req, res, _next) => {
    const status = err.status && err.status < 500 ? err.status : 500
    if (status === 500) console.error(err.message)
    res.status(status).json({ error: status === 500 ? 'Server error.' : 'Invalid request.' })
  })

  return app
}
