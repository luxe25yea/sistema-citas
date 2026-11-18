import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type Accent = 'brand' | 'sky' | 'violet' | 'amber'

const ACCENTS: Record<Accent, { chip: string; halo: string }> = {
  brand: { chip: 'bg-brand/10 text-brand ring-brand/20', halo: 'bg-brand/10' },
  sky: { chip: 'bg-sky-400/10 text-sky-300 ring-sky-400/20', halo: 'bg-sky-400/10' },
  violet: { chip: 'bg-violet-400/10 text-violet-300 ring-violet-400/20', halo: 'bg-violet-400/10' },
  amber: { chip: 'bg-amber-400/10 text-amber-300 ring-amber-400/20', halo: 'bg-amber-400/10' },
}

interface StatCardProps {
  label: string
  value: ReactNode
  hint?: string
  icon: LucideIcon
  accent?: Accent
}

export function StatCard({ label, value, hint, icon: Icon, accent = 'brand' }: StatCardProps) {
  const style = ACCENTS[accent]
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-line bg-surface/80 p-5 shadow-[0_30px_80px_-60px_rgba(2,8,20,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/25">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full blur-3xl transition-opacity duration-300 opacity-60 group-hover:opacity-100 ${style.halo}`}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums tracking-tight text-ink">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted/80">{hint}</p>}
        </div>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${style.chip}`}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
        </span>
      </div>
    </div>
  )
}
