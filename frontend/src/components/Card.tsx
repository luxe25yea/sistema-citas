import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
  /** Añade un halo de marca en la esquina superior derecha */
  glow?: boolean
}

export function Card({ children, className = '', glow = false }: CardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-line bg-surface/80 shadow-[0_30px_80px_-60px_rgba(2,8,20,0.9)] backdrop-blur-sm ${className}`}
    >
      {glow && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-brand/10 blur-3xl"
        />
      )}
      <div className="relative">{children}</div>
    </div>
  )
}

interface CardHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export function CardHeader({ title, description, actions }: CardHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="font-display text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
