import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function Skeleton({ className = '' }: { className?: string }) {
  return <span className={`skeleton block rounded-lg ${className}`} />
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3 px-5 py-4">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, colIndex) => (
            <Skeleton key={colIndex} className={`h-4 ${colIndex === 0 ? 'w-3/4' : 'w-full'}`} />
          ))}
        </div>
      ))}
    </div>
  )
}

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-elevated/50">
        <span className="absolute inset-0 rounded-2xl bg-brand/5 blur-lg" />
        <Icon className="relative h-6 w-6 text-muted" strokeWidth={1.6} />
      </span>
      <div>
        <p className="font-display text-sm font-semibold text-ink">{title}</p>
        {description && <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

type AlertTone = 'error' | 'info' | 'success'

const ALERT_TONES: Record<AlertTone, string> = {
  error: 'border-rose-500/25 bg-rose-500/[0.07] text-rose-200',
  info: 'border-sky-500/25 bg-sky-500/[0.07] text-sky-200',
  success: 'border-emerald-500/25 bg-emerald-500/[0.07] text-emerald-200',
}

interface InlineAlertProps {
  tone?: AlertTone
  title?: string
  children: ReactNode
}

export function InlineAlert({ tone = 'error', title, children }: InlineAlertProps) {
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${ALERT_TONES[tone]}`}>
      {title && <p className="mb-0.5 font-semibold">{title}</p>}
      <div className="text-[13px] leading-relaxed opacity-90">{children}</div>
    </div>
  )
}
