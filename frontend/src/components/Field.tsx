import type { ReactNode } from 'react'

interface FieldProps {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
}

/** Envoltura de campo: etiqueta, ayuda y error por campo (400 de Bean Validation). */
export function Field({ label, htmlFor, error, hint, required, children }: FieldProps) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted"
      >
        {label}
        {required && <span className="text-rose-400">*</span>}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-400">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted/80">{hint}</p>
      )}
    </div>
  )
}

export const inputClass =
  'w-full rounded-xl border border-line bg-elevated/40 px-3.5 py-2.5 text-sm text-ink shadow-inner outline-none transition placeholder:text-muted/50 focus:border-brand/50 focus:bg-elevated/60 focus:ring-4 focus:ring-brand/10 disabled:opacity-50'

export const inputErrorClass = 'border-rose-500/50 focus:border-rose-400 focus:ring-rose-500/10'
