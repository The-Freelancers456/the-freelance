import React, { useCallback, useEffect, useState } from 'react'
import { Download, LogOut, RefreshCw, Search } from 'lucide-react'
import { API_URL } from '../lib/api'

interface Inquiry {
  id: number
  name: string
  email: string
  phone: string
  category: string
  description: string
  created_at: string
}

const STORAGE_KEY = 'tf-admin-password'

const inputClass =
  'w-full px-4 py-3 rounded-xl bg-navy-950 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:border-brand-orange text-sm'
const buttonClass =
  'px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-white/10 text-sm text-slate-200 flex items-center gap-2 disabled:opacity-50'

const formatDate = (value: string) =>
  new Date(value).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  })

// Ten-digit numbers are treated as Indian numbers
const whatsappLink = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`
}

function downloadCsv(rows: Inquiry[]) {
  const columns = ['id', 'created_at', 'name', 'email', 'phone', 'category', 'description'] as const
  // Visitor text starting with = + - @ could run as a spreadsheet formula, so prefix it
  const cell = (value: string | number) => {
    const text = String(value)
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
    return `"${safe.replace(/"/g, '""')}"`
  }
  const csv = [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'inquiries.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export const AdminPage: React.FC = () => {
  const [password, setPassword] = useState('')
  const [inquiries, setInquiries] = useState<Inquiry[] | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async (key: string) => {
    setLoading(true)
    setError('')
    try {
      if (!API_URL) throw new Error('VITE_API_URL is not set for this website.')
      const res = await fetch(`${API_URL}/api/inquiries`, {
        headers: { Authorization: `Bearer ${key}` },
      })
      const body = await res.json().catch(() => ({}))
      if (res.status === 401) {
        sessionStorage.removeItem(STORAGE_KEY)
        setInquiries(null)
      }
      if (!res.ok) throw new Error(body.error || 'Could not load entries.')
      sessionStorage.setItem(STORAGE_KEY, key)
      setInquiries(body.inquiries)
    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'Cannot reach the backend. Check that it is running, then try again.'
          : (err as Error).message
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    document.title = 'Admin | THE FREELANCE'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)

    const saved = sessionStorage.getItem(STORAGE_KEY)
    if (saved) {
      setPassword(saved)
      load(saved)
    }
    return () => meta.remove()
  }, [load])

  const logout = () => {
    sessionStorage.removeItem(STORAGE_KEY)
    setPassword('')
    setInquiries(null)
    setError('')
  }

  if (!inquiries) {
    return (
      <main className="min-h-screen bg-navy-950 flex items-center justify-center p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            load(password)
          }}
          className="w-full max-w-sm rounded-3xl p-8 bg-navy-900 border border-brand-cyan/25 space-y-4"
        >
          <h1 className="font-editorial text-2xl font-bold text-white">Admin Login</h1>
          <label className="block text-xs font-mono text-slate-300 uppercase tracking-wider">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClass} mt-1.5`}
            />
          </label>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-light text-white font-semibold text-sm disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'View Entries'}
          </button>
        </form>
      </main>
    )
  }

  const term = query.trim().toLowerCase()
  const visible = inquiries.filter((i) =>
    [i.name, i.email, i.phone, i.category, i.description].some((v) => v.toLowerCase().includes(term))
  )

  return (
    <main className="min-h-screen bg-navy-950 px-4 sm:px-6 lg:px-8 py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial text-3xl font-bold text-white">Project Inquiries</h1>
            <p className="text-sm text-slate-400">
              {visible.length} of {inquiries.length} entries (times in IST)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => load(password)} disabled={loading} className={buttonClass}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button onClick={() => downloadCsv(visible)} disabled={!visible.length} className={buttonClass}>
              <Download className="w-4 h-4" /> CSV
            </button>
            <button onClick={logout} className={buttonClass}>
              <LogOut className="w-4 h-4" /> Log out
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search entries"
            placeholder="Search name, email, phone, category or description"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${inputClass} pl-11`}
          />
        </div>

        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

        {!visible.length && (
          <p className="text-center text-slate-400 py-16">
            {inquiries.length ? 'No entries match your search.' : 'No entries yet.'}
          </p>
        )}

        <ul className="space-y-4">
          {visible.map((i) => (
            <li key={i.id} className="rounded-2xl p-6 bg-navy-900 border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-white break-all">{i.name}</h2>
                <time dateTime={i.created_at} className="text-xs font-mono text-slate-400">
                  {formatDate(i.created_at)}
                </time>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <a href={`mailto:${encodeURIComponent(i.email)}`} className="text-brand-cyan break-all">{i.email}</a>
                <a href={whatsappLink(i.phone)} target="_blank" rel="noopener noreferrer" className="text-emerald-400">
                  WhatsApp: {i.phone}
                </a>
                <span className="text-brand-orange">{i.category}</span>
              </div>
              <p className="text-sm text-slate-300 whitespace-pre-wrap break-words">{i.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
