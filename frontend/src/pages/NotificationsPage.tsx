import { useMemo, useState } from 'react'
import { listNotifications } from '../api/notifications'
import { listPatients } from '../api/patients'
import { Card, CardHeader } from '../components/Card'
import { Banner, EmptyState, Spinner } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime, fullName } from '../lib/format'

export function NotificationsPage() {
  const [patientFilter, setPatientFilter] = useState<number | ''>('')
  const [appointmentFilter, setAppointmentFilter] = useState('')
  const [filterError, setFilterError] = useState<string | null>(null)

  const patients = useAsync(() => listPatients(), [])

  const appointmentId = appointmentFilter.trim() === '' ? undefined : Number(appointmentFilter)
  const invalidAppointmentId = appointmentId !== undefined && (!Number.isInteger(appointmentId) || appointmentId <= 0)

  const notifications = useAsync(
    () =>
      invalidAppointmentId || filterError
        ? Promise.resolve([])
        : listNotifications({
            patientId: patientFilter === '' ? undefined : patientFilter,
            appointmentId,
          }),
    [patientFilter, appointmentId, invalidAppointmentId],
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

  return (
    <>
      <PageHeader
        title="Notificaciones"
        description="Bandeja de notificaciones generadas automáticamente al confirmar una cita."
      />

      {filterError && (
        <div className="mb-4">
          <Banner tone="error" title="Filtro inválido">
            {filterError}
          </Banner>
        </div>
      )}

      {notifications.error && (
        <div className="mb-4">
          <Banner tone="error" title="No se pudieron cargar las notificaciones">
            {notifications.error}
          </Banner>
        </div>
      )}

      <Card>
        <CardHeader
          title={`${notifications.data?.length ?? 0} notificación(es)`}
          description="Filtra por paciente o por cita"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={patientFilter}
                onChange={(event) =>
                  setPatientFilter(event.target.value === '' ? '' : Number(event.target.value))
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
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
                className="w-28 rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
              <button
                type="button"
                onClick={notifications.reload}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                ⟳
              </button>
            </div>
          }
        />

        {notifications.loading ? (
          <Spinner label="Cargando notificaciones…" />
        ) : (notifications.data ?? []).length === 0 ? (
          <EmptyState
            title="Sin notificaciones"
            description="Al reservar una cita, appointment-service llama a notification-service vía OpenFeign y aquí aparece el registro."
          />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-16">ID</Th>
                <Th className="w-20">Cita</Th>
                <Th>Paciente</Th>
                <Th>Destinatario</Th>
                <Th>Mensaje</Th>
                <Th>Enviada</Th>
              </Tr>
            </THead>
            <TBody>
              {(notifications.data ?? []).map((notification) => (
                <Tr key={notification.id}>
                  <Td className="tabular-nums text-slate-400">#{notification.id}</Td>
                  <Td className="tabular-nums">#{notification.appointmentId}</Td>
                  <Td className="whitespace-nowrap font-medium text-slate-800">
                    {namesById.get(notification.patientId) ?? `Paciente #${notification.patientId}`}
                  </Td>
                  <Td className="text-slate-600">{notification.recipientEmail}</Td>
                  <Td className="max-w-80 text-slate-600">
                    <span title={notification.message}>{notification.message}</span>
                  </Td>
                  <Td className="whitespace-nowrap tabular-nums text-slate-500">
                    {formatDateTime(notification.createdAt)}
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  )
}
