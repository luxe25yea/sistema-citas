import { BellOff, RefreshCw, Send, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { listNotifications } from '../api/notifications'
import { listPatients } from '../api/patients'
import { Avatar } from '../components/Avatar'
import { Badge } from '../components/Badge'
import { Card, CardHeader } from '../components/Card'
import { EmptyState, InlineAlert, Skeleton } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { useAsync } from '../hooks/useAsync'
import { useAuth } from '../lib/auth'
import { formatDateTime, fullName } from '../lib/format'

export function NotificationsPage() {
  const { user } = useAuth()
  const role = user?.role ?? 'ADMIN'

  const [patientFilter, setPatientFilter] = useState<number | ''>('')
  const [appointmentFilter, setAppointmentFilter] = useState('')
  const [debouncedAppointmentFilter, setDebouncedAppointmentFilter] = useState('')
  const [filterError, setFilterError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedAppointmentFilter(appointmentFilter), 250)
    return () => window.clearTimeout(timer)
  }, [appointmentFilter])

  const patients = useAsync((signal) => listPatients(signal), [])

  const effectivePatientId = role === 'PATIENT' ? user?.patientId : patientFilter === '' ? undefined : patientFilter
  const parsedAppointmentId =
    debouncedAppointmentFilter.trim() === '' ? undefined : Number(debouncedAppointmentFilter)
  const invalidAppointmentId =
    parsedAppointmentId !== undefined && (!Number.isInteger(parsedAppointmentId) || parsedAppointmentId <= 0)

  const notifications = useAsync(
    (signal) =>
      invalidAppointmentId
        ? Promise.resolve([])
        : listNotifications(
            {
              patientId: effectivePatientId,
              appointmentId: parsedAppointmentId,
            },
            signal,
          ),
    [effectivePatientId, parsedAppointmentId, invalidAppointmentId],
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
  const activeFilters = [
    role === 'PATIENT' || patientFilter === '' ? null : namesById.get(patientFilter) ?? `Paciente #${patientFilter}`,
    appointmentFilter.trim() === '' ? null : `Cita #${appointmentFilter}`,
  ].filter((value): value is string => value !== null)

  return (
    <>
      <PageHeader
        eyebrow="Comunicaciones"
        title={role === 'PATIENT' ? 'Mis avisos' : 'Notificaciones'}
        description={
          role === 'PATIENT'
            ? 'Historial de confirmaciones y recordatorios de tus citas por WhatsApp.'
            : 'Confirmaciones por WhatsApp. La aceptación de Meta no confirma que el mensaje se haya entregado o leído.'
        }
      />

      {(filterError || notifications.error || patients.error) && (
        <div className="mb-4 space-y-2">
          {filterError && (
            <InlineAlert tone="error" title="Filtro inválido">
              <span id="appointment-filter-error">{filterError}</span>
            </InlineAlert>
          )}
          {!filterError && notifications.error && (
            <InlineAlert tone="error" title="No se pudieron cargar las notificaciones">
              {notifications.error}
            </InlineAlert>
          )}
          {patients.error && (
            <InlineAlert tone="error" title="No se pudo cargar el directorio de pacientes">
              {patients.error}
            </InlineAlert>
          )}
        </div>
      )}

      <Card>
        <CardHeader
          title={`${items.length} ${items.length === 1 ? 'aviso' : 'avisos'}`}
          description={
            activeFilters.length > 0
              ? `Filtros activos: ${activeFilters.join(' · ')}`
              : role === 'PATIENT'
                ? 'Filtra por número de cita.'
                : 'Filtra por paciente o número de cita.'
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {role !== 'PATIENT' && (
                <select
                  aria-label="Filtrar por paciente"
                  value={patientFilter}
                  onChange={(event) =>
                    setPatientFilter(event.target.value === '' ? '' : Number(event.target.value))
                  }
                  className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                >
                  <option value="">Todos los pacientes</option>
                  {(patients.data ?? []).map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {fullName(patient)}
                    </option>
                  ))}
                </select>
              )}

              <input
                type="number"
                aria-label="Filtrar por número de cita"
                min={1}
                value={appointmentFilter}
                onChange={(event) => handleAppointmentFilter(event.target.value)}
                aria-invalid={Boolean(filterError)}
                aria-describedby={filterError ? 'appointment-filter-error' : undefined}
                placeholder="ID de cita"
                className="w-28 rounded-md border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/15"
              />

              {activeFilters.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPatientFilter('')
                    setAppointmentFilter('')
                    setFilterError(null)
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpiar
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  notifications.reload()
                  if (patients.error) patients.reload()
                }}
                title="Recargar"
                aria-label="Recargar"
                disabled={notifications.loading || invalidAppointmentId}
                className="rounded-md border border-line bg-surface p-2 text-muted transition-colors hover:bg-elevated hover:text-ink disabled:cursor-wait disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${notifications.loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          }
        />

        {notifications.loading ? (
          <div className="space-y-4 px-5 py-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex gap-3">
                <Skeleton className="h-9 w-9 rounded-md" />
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
            title="No hay avisos para mostrar"
            description="Las confirmaciones y el estado de cada envío aparecerán aquí."
          />
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {items.map((notification) => {
              const patientName =
                namesById.get(notification.patientId) ?? `Paciente #${notification.patientId}`
              return (
                <li key={notification.id} className="flex gap-3 px-5 py-4 transition-colors hover:bg-elevated/25">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-elevated text-brand">
                    <Send className="h-4 w-4" strokeWidth={1.9} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Avatar name={patientName} size="sm" />
                      <span className="text-sm font-semibold text-ink">{patientName}</span>
                      <Badge tone="neutral" dot={false}>
                        cita #{notification.appointmentId}
                      </Badge>
                      <Badge tone="info" dot={false}>
                        WhatsApp
                      </Badge>
                      <Badge
                        tone={
                          notification.status === 'SENT'
                            ? 'success'
                            : notification.status === 'PENDING'
                              ? 'warning'
                              : notification.status === 'FAILED'
                                ? 'danger'
                                : 'neutral'
                        }
                        dot={false}
                      >
                        {notification.status === 'SENT'
                          ? 'Aceptada por WhatsApp'
                          : notification.status === 'PENDING'
                            ? 'Pendiente'
                            : notification.status === 'FAILED'
                              ? 'Fallida'
                              : 'Omitida: sin consentimiento'}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink/85">{notification.message}</p>
                    <p className="mt-1 text-[11px] text-muted">
                      {notification.recipientPhone} · {formatDateTime(notification.createdAt)}
                    </p>
                    {notification.deliveryError && (
                      <p className="mt-1 text-xs text-rose-700 [data-theme=dark]:text-rose-300">
                        {notification.deliveryError}
                      </p>
                    )}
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
