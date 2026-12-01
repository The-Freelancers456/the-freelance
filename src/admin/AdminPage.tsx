import React, { useCallback, useEffect, useState } from 'react'
import { Download, LogOut, RefreshCw, Search, Trash2 } from 'lucide-react'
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

const dangerButtonClass =
  'px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-semibold text-white flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed'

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

function downloadCsv(rows: Inquiry[], filename = 'inquiries.csv') {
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
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

interface PendingDelete {
  rows: Inquiry[]
  isClearAll: boolean
}

interface ConfirmDeleteProps extends PendingDelete {
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

const ConfirmDelete: React.FC<ConfirmDeleteProps> = ({ rows, isClearAll, busy, onCancel, onConfirm }) => {
  // Clearing all entries is only allowed after the backup has been downloaded
  const [backedUp, setBackedUp] = useState(false)
  const openModal = useCallback((dialog: HTMLDialogElement | null) => {
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  const count = `${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}`

  return (
    <dialog
      ref={openModal}
      aria-labelledby="confirm-delete-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onCancel()
      }}
      onClose={onCancel}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl p-6 bg-navy-900 border border-red-500/40 text-slate-300 backdrop:bg-black/70 space-y-4"
    >
      <h2 id="confirm-delete-title" className="text-xl font-bold text-white">
        {isClearAll ? `Clear all ${count}?` : `Delete ${count}?`}
      </h2>
      <p className="text-sm break-words">
        {rows.length === 1 && `From ${rows[0].name} (${rows[0].email}). `}
        This permanently deletes from the database and cannot be undone.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          downloadCsv(rows, `inquiries-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.csv`)
          setBackedUp(true)
        }}
        className={buttonClass}
      >
        <Download className="w-4 h-4" /> Export {count} to CSV
      </button>
      {isClearAll && (
        <p className="text-xs text-slate-400">
          {backedUp
            ? 'Check that the CSV file is in your downloads before continuing.'
            : 'Export the CSV backup to enable clearing.'}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button type="button" autoFocus disabled={busy} onClick={onCancel} className={buttonClass}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy || (isClearAll && !backedUp)}
          onClick={onConfirm}
          className={dangerButtonClass}
        >
          <Trash2 className="w-4 h-4" /> {busy ? 'Deleting...' : isClearAll ? 'Clear all' : 'Delete'}
        </button>
      </div>
    </dialog>
  )
}

export const AdminPage: React.FC = () => {
  const [password, setPassword] = useState('')
  const [inquiries, setInquiries] = useState<Inquiry[] | null>(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [pending, setPending] = useState<PendingDelete | null>(null)
  const [deleting, setDeleting] = useState(false)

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
    setSelected(new Set())
    setPending(null)
  }

  const confirmDelete = async () => {
    if (!pending) return
    const ids = pending.rows.map((r) => r.id)
    setDeleting(true)
    setError('')
    try {
      const res = await fetch(`${API_URL}/api/inquiries/delete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${password}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      })
      const body = await res.json().catch(() => ({}))
      if (res.status === 401) {
        logout()
        setError(body.error || 'Please log in again.')
        return
      }
      if (!res.ok) throw new Error(body.error || 'Could not delete entries.')
      const removed = new Set(ids)
      setInquiries((current) => current && current.filter((i) => !removed.has(i.id)))
      setSelected(new Set())
      // Reload to pick up new entries, or older ones beyond the 1000 shown
      await load(password)
    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'Lost connection to the backend. Press Refresh to check what was deleted.'
          : (err as Error).message
      )
    } finally {
      setDeleting(false)
      setPending(null)
    }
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

  // Only entries that are both ticked and currently shown can be deleted
  const selectedRows = visible.filter((i) => selected.has(i.id))
  const allSelected = visible.length > 0 && selectedRows.length === visible.length
  const busy = loading || deleting

  const toggle = (id: number) =>
    setSelected((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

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
            <button
              onClick={() => setPending({ rows: inquiries, isClearAll: true })}
              disabled={busy || !inquiries.length}
              className={`${buttonClass} !text-red-400`}
            >
              <Trash2 className="w-4 h-4" /> Clear all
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

        {visible.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-3 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={allSelected}
                ref={(el) => {
                  if (el) el.indeterminate = selectedRows.length > 0 && !allSelected
                }}
                onChange={() => setSelected(new Set(allSelected ? [] : visible.map((i) => i.id)))}
                className="w-4 h-4 accent-brand-orange"
              />
              Select all {term ? 'search results' : ''} ({selectedRows.length} selected)
            </label>
            <button
              onClick={() => setPending({ rows: selectedRows, isClearAll: false })}
              disabled={busy || !selectedRows.length}
              className={dangerButtonClass}
            >
              <Trash2 className="w-4 h-4" /> Delete selected
            </button>
          </div>
        )}

        {!visible.length && (
          <p className="text-center text-slate-400 py-16">
            {inquiries.length ? 'No entries match your search.' : 'No entries yet.'}
          </p>
        )}

        <ul className="space-y-4">
          {visible.map((i) => (
            <li key={i.id} className="rounded-2xl p-6 bg-navy-900 border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <input
                    type="checkbox"
                    aria-label={`Select entry from ${i.name}`}
                    checked={selected.has(i.id)}
                    onChange={() => toggle(i.id)}
                    className="w-4 h-4 shrink-0 accent-brand-orange"
                  />
                  <h2 className="text-lg font-bold text-white break-all">{i.name}</h2>
                </div>
                <div className="flex items-center gap-3">
                  <time dateTime={i.created_at} className="text-xs font-mono text-slate-400">
                    {formatDate(i.created_at)}
                  </time>
                  <button
                    onClick={() => setPending({ rows: [i], isClearAll: false })}
                    disabled={busy}
                    aria-label={`Delete entry from ${i.name}`}
                    title="Delete"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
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

      {pending && (
        <ConfirmDelete
          {...pending}
          busy={deleting}
          onCancel={() => setPending(null)}
          onConfirm={confirmDelete}
        />
      )}
    </main>
  )
}
