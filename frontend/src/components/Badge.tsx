import type { ReactNode } from 'react'

export type BadgeTone = 'success' | 'danger' | 'warning' | 'neutral' | 'info' | 'brand'

const TONES: Record<BadgeTone, { chip: string; dot: string }> = {
  success: {
    chip: 'bg-emerald-50 text-emerald-800 ring-emerald-200 [data-theme=dark]:bg-emerald-500/10 [data-theme=dark]:text-emerald-300 [data-theme=dark]:ring-emerald-500/25',
    dot: 'bg-emerald-600 [data-theme=dark]:bg-emerald-400',
  },
  danger: {
    chip: 'bg-rose-50 text-rose-800 ring-rose-200 [data-theme=dark]:bg-rose-500/10 [data-theme=dark]:text-rose-300 [data-theme=dark]:ring-rose-500/25',
    dot: 'bg-rose-600 [data-theme=dark]:bg-rose-400',
  },
  warning: {
    chip: 'bg-amber-50 text-amber-800 ring-amber-200 [data-theme=dark]:bg-amber-500/10 [data-theme=dark]:text-amber-300 [data-theme=dark]:ring-amber-500/25',
    dot: 'bg-amber-600 [data-theme=dark]:bg-amber-400',
  },
  info: {
    chip: 'bg-brand/10 text-brand ring-brand/20',
    dot: 'bg-brand',
  },
  brand: {
    chip: 'bg-brand/10 text-brand ring-brand/20',
    dot: 'bg-brand',
  },
  neutral: {
    chip: 'bg-slate-100 text-slate-700 ring-slate-200 [data-theme=dark]:bg-slate-500/10 [data-theme=dark]:text-slate-300 [data-theme=dark]:ring-slate-500/20',
    dot: 'bg-slate-500 [data-theme=dark]:bg-slate-400',
  },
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
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold ring-1 ring-inset ${style.chip}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />}
      {children}
    </span>
  )
}
