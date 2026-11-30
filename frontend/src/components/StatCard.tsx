import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: ReactNode
}

export function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="rounded-lg border border-line border-l-[3px] border-l-brand bg-surface px-4 py-4 shadow-sm shadow-slate-900/[0.025] [data-theme=dark]:shadow-black/10">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-2 text-[26px] font-semibold leading-none tabular-nums text-ink">{value}</p>
    </div>
  )
}
