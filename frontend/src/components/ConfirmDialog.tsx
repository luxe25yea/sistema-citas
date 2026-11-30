import { AlertTriangle } from 'lucide-react'
import { useId, useRef } from 'react'
import { Button } from './Button'
import { useDialogA11y } from '../hooks/useDialogA11y'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  loading?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  useDialogA11y(open, onClose, dialogRef)

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-slate-950/45"
          />

          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            tabIndex={-1}
            className="relative w-full max-w-md rounded-lg border border-line bg-surface p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200 [data-theme=dark]:bg-rose-500/10 [data-theme=dark]:text-rose-300 [data-theme=dark]:ring-rose-500/25">
                <AlertTriangle aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <div>
                <h3 id={titleId} className="text-base font-semibold text-ink">{title}</h3>
                <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
                Volver
              </Button>
              <Button variant="danger" size="sm" onClick={onConfirm} disabled={loading}>
                {loading ? 'Procesando…' : confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
