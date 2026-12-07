import React, { useState } from 'react'
import {
  Globe, ShoppingBag, Building2, CalendarCheck, Armchair, Camera, Smartphone,
  Warehouse, Wallet, Users, Dumbbell, Boxes, Contact, LayoutDashboard, Stethoscope,
  LayoutTemplate, CheckCircle2, LucideIcon,
} from 'lucide-react'
import { portfolioProjects } from '../data/siteData'
import { PortfolioGroup } from '../types'

const icons: Record<string, LucideIcon> = {
  Globe, ShoppingBag, Building2, CalendarCheck, Armchair, Camera, Smartphone,
  Warehouse, Wallet, Users, Dumbbell, Boxes, Contact, LayoutDashboard, Stethoscope, LayoutTemplate,
}

const accent = {
  orange: { text: 'text-brand-orange', border: 'hover:border-brand-orange/50', chip: 'bg-brand-orange/10 border-brand-orange/25 text-brand-orange' },
  cyan: { text: 'text-brand-cyan', border: 'hover:border-brand-cyan/50', chip: 'bg-brand-cyan/10 border-brand-cyan/25 text-brand-cyan' },
  emerald: { text: 'text-emerald-400', border: 'hover:border-emerald-400/50', chip: 'bg-emerald-400/10 border-emerald-400/25 text-emerald-400' },
}

const filters: ('All' | PortfolioGroup)[] = ['All', 'Websites', 'Commerce & Booking', 'Business Systems']

export const PortfolioShowcase: React.FC = () => {
  const [filter, setFilter] = useState<'All' | PortfolioGroup>('All')
  const visible = portfolioProjects.filter((p) => filter === 'All' || p.group === filter)

  return (
    <div data-reveal className="mt-24 pt-16 border-t border-white/10">
      <div className="max-w-3xl mb-10">
        <h3 className="font-editorial text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
          More Projects
        </h3>
        <p className="text-base text-slate-300 leading-relaxed">
          Websites, e-commerce, booking platforms, and business software we build across industries.
        </p>
      </div>

        <div className="flex flex-wrap gap-2 mb-10" role="tablist" aria-label="Filter projects">
          {filters.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-mono border transition-colors ${
                filter === f
                  ? 'bg-brand-orange text-white border-brand-orange'
                  : 'bg-navy-900 text-slate-300 border-white/10 hover:border-white/30'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((p) => {
            const Icon = icons[p.iconName] ?? Globe
            const a = accent[p.accentColor]
            return (
              <article
                key={p.id}
                className={`group p-6 rounded-2xl bg-navy-900 border border-white/10 ${a.border} transition-all duration-300 hover:-translate-y-1`}
              >
                <div className="flex items-center justify-between mb-5">
                  <div className={`w-11 h-11 rounded-xl bg-navy-950 border border-white/10 flex items-center justify-center ${a.text}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">{p.category}</span>
                </div>
                <h3 className="font-editorial text-xl font-bold text-white mb-2">{p.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed mb-4">{p.description}</p>
                <ul className="space-y-1.5 mb-4">
                  {p.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${a.text}`} />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {p.features.map((f) => (
                    <span key={f} className={`px-2.5 py-1 rounded-md border text-xs font-mono ${a.chip}`}>
                      {f}
                    </span>
                  ))}
                </div>
                <div className="pt-4 border-t border-white/10 text-[11px] font-mono text-slate-400">
                  {p.technologies.join(' • ')}
                </div>
              </article>
            )
          })}
        </div>
    </div>
  )
}
