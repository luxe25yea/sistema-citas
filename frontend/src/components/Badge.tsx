import type { ReactNode } from 'react'

export type BadgeTone = 'success' | 'danger' | 'warning' | 'neutral' | 'info' | 'brand'

const TONES: Record<BadgeTone, { chip: string; dot: string }> = {
  success: { chip: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/25', dot: 'bg-emerald-400' },
  danger: { chip: 'bg-rose-500/10 text-rose-300 ring-rose-500/25', dot: 'bg-rose-400' },
  warning: { chip: 'bg-amber-500/10 text-amber-300 ring-amber-500/25', dot: 'bg-amber-400' },
  info: { chip: 'bg-sky-500/10 text-sky-300 ring-sky-500/25', dot: 'bg-sky-400' },
  brand: { chip: 'bg-brand/10 text-brand ring-brand/25', dot: 'bg-brand' },
  neutral: { chip: 'bg-slate-500/10 text-slate-300 ring-slate-500/20', dot: 'bg-slate-400' },
}

interface BadgeProps {
  tone?: BadgeTone
  dot?: boolean
  children: ReactNode
}

export function Badge({ tone = 'neutral', dot = true, children }: BadgeProps) {
  const style = TONES[tone]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${style.chip}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />}
      {children}
    </span>
  )
}
