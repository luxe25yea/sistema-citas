import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: ReactNode
  hint?: string
  accent?: 'teal' | 'sky' | 'amber' | 'violet'
}

const ACCENTS = {
  teal: 'from-teal-500 to-emerald-500',
  sky: 'from-sky-500 to-cyan-500',
  amber: 'from-amber-500 to-orange-500',
  violet: 'from-violet-500 to-fuchsia-500',
}

export function StatCard({ label, value, hint, accent = 'teal' }: StatCardProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${ACCENTS[accent]}`} />
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
