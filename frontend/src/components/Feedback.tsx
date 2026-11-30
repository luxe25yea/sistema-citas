import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton block rounded-lg ${className}`} />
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
      <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-elevated text-muted">
        <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
      </span>
      <div>
        <p className="text-sm font-semibold text-ink">{title}</p>
        {description && <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

type AlertTone = 'error' | 'info' | 'success'

const ALERT_TONES: Record<AlertTone, string> = {
  error:
    'border-rose-200 bg-rose-50 text-rose-800 [data-theme=dark]:border-rose-500/25 [data-theme=dark]:bg-rose-500/[0.07] [data-theme=dark]:text-rose-200',
  info:
    'border-brand/20 bg-brand/10 text-brand [data-theme=dark]:border-brand/25 [data-theme=dark]:bg-brand/[0.07] [data-theme=dark]:text-brand',
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-800 [data-theme=dark]:border-emerald-500/25 [data-theme=dark]:bg-emerald-500/[0.07] [data-theme=dark]:text-emerald-200',
}

interface InlineAlertProps {
  tone?: AlertTone
  title?: string
  children: ReactNode
}

export function InlineAlert({ tone = 'error', title, children }: InlineAlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`rounded-md border px-4 py-3 text-sm ${ALERT_TONES[tone]}`}
    >
      {title && <p className="mb-0.5 font-semibold">{title}</p>}
      <div className="text-[13px] leading-relaxed opacity-90">{children}</div>
    </div>
  )
}
