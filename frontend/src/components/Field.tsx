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
        className="mb-1.5 flex items-center gap-1 text-[12px] font-semibold text-ink"
      >
        {label}
        {required && <span className="text-rose-400">*</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600 [data-theme=dark]:text-rose-300">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="mt-1.5 text-xs text-muted/80">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export const inputClass =
  'w-full rounded-md border border-line bg-surface px-3 py-2.5 text-[13px] text-ink outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:opacity-50'

export const inputErrorClass = 'border-rose-500/50 focus:border-rose-400 focus:ring-rose-500/10'
