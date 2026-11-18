import { BellOff, RefreshCw, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { listNotifications } from '../api/notifications'
import { listPatients } from '../api/patients'
import { Avatar } from '../components/Avatar'
import { Badge } from '../components/Badge'
import { Card, CardHeader } from '../components/Card'
import { EmptyState, InlineAlert, Skeleton } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime, fullName } from '../lib/format'

export function NotificationsPage() {
  const [patientFilter, setPatientFilter] = useState<number | ''>('')
  const [appointmentFilter, setAppointmentFilter] = useState('')
  const [filterError, setFilterError] = useState<string | null>(null)

  const patients = useAsync(() => listPatients(), [])

  const parsedAppointmentId = appointmentFilter.trim() === '' ? undefined : Number(appointmentFilter)
  const invalidAppointmentId =
    parsedAppointmentId !== undefined && (!Number.isInteger(parsedAppointmentId) || parsedAppointmentId <= 0)

  const notifications = useAsync(
    () =>
      invalidAppointmentId
        ? Promise.resolve([])
        : listNotifications({
            patientId: patientFilter === '' ? undefined : patientFilter,
            appointmentId: parsedAppointmentId,
          }),
    [patientFilter, parsedAppointmentId, invalidAppointmentId],
  )

  const namesById = useMemo(() => {
    const map = new Map<number, string>()
    for (const patient of patients.data ?? []) map.set(patient.id, fullName(patient))
    return map
  }, [patients.data])

  function handleAppointmentFilter(value: string) {
    setAppointmentFilter(value)
    if (value.trim() === '') {
      setFilterError(null)
      return
    }
    const parsed = Number(value)
    setFilterError(Number.isInteger(parsed) && parsed > 0 ? null : 'El ID de cita debe ser un número entero positivo.')
  }

  const items = notifications.data ?? []

  return (
    <>
      <PageHeader
        eyebrow="notification-service"
        title="Notificaciones"
        description="Bandeja de notificaciones generadas automáticamente al confirmar una cita."
      />

      {(filterError || notifications.error) && (
        <div className="mb-4">
          <InlineAlert tone="error" title={filterError ? 'Filtro inválido' : 'No se pudieron cargar las notificaciones'}>
            {filterError ?? notifications.error}
          </InlineAlert>
        </div>
      )}

      <Card>
        <CardHeader
          title={`${items.length} notificación(es)`}
          description="Filtra por paciente o por cita"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={patientFilter}
                onChange={(event) =>
                  setPatientFilter(event.target.value === '' ? '' : Number(event.target.value))
                }
                className="rounded-xl border border-line bg-elevated/40 px-3 py-1.5 text-sm text-ink outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
              >
                <option value="">Todos los pacientes</option>
                {(patients.data ?? []).map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {fullName(patient)}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min={1}
                value={appointmentFilter}
                onChange={(event) => handleAppointmentFilter(event.target.value)}
                placeholder="ID de cita"
                className="w-28 rounded-xl border border-line bg-elevated/40 px-3 py-1.5 text-sm text-ink outline-none transition placeholder:text-muted/50 focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
              />

              <button
                type="button"
                onClick={notifications.reload}
                title="Recargar"
                aria-label="Recargar"
                className="rounded-xl border border-line bg-elevated/40 p-2 text-muted transition-colors hover:border-brand/30 hover:text-ink"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          }
        />

        {notifications.loading ? (
          <div className="space-y-4 px-5 py-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex gap-3">
                <Skeleton className="h-9 w-9 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={BellOff}
            title="Sin notificaciones"
            description="Al reservar una cita, appointment-service llama a notification-service vía OpenFeign y aquí aparece el registro."
          />
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {items.map((notification) => {
              const patientName =
                namesById.get(notification.patientId) ?? `Paciente #${notification.patientId}`
              return (
                <li key={notification.id} className="flex gap-3 px-5 py-4 transition-colors hover:bg-elevated/25">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-inset ring-brand/20">
                    <Send className="h-4 w-4" strokeWidth={1.9} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Avatar name={patientName} size="sm" />
                      <span className="text-sm font-semibold text-ink">{patientName}</span>
                      <Badge tone="neutral" dot={false}>
                        cita #{notification.appointmentId}
                      </Badge>
                      <Badge tone="success" dot={false}>
                        {notification.status}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink/85">{notification.message}</p>
                    <p className="mt-1 text-[11px] text-muted">
                      {notification.recipientEmail} · {formatDateTime(notification.createdAt)}
                    </p>
                  </div>

                  <span className="hidden self-center rounded-md border border-line bg-elevated/40 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-muted sm:block">
                    #{notification.id}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </>
  )
}
