import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { listAppointments } from '../api/appointments'
import { listNotifications } from '../api/notifications'
import { listPatients } from '../api/patients'
import { Badge } from '../components/Badge'
import { Card, CardHeader } from '../components/Card'
import { Banner, EmptyState, Spinner } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../components/StatCard'
import { TBody, Td, Th, THead, Tr, Table } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime, fullName } from '../lib/format'

const buttonPrimary =
  'inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800'

export function Dashboard() {
  const patients = useAsync(() => listPatients(), [])
  const appointments = useAsync(() => listAppointments(), [])
  const notifications = useAsync(() => listNotifications(), [])

  const namesById = useMemo(() => {
    const map = new Map<number, string>()
    for (const patient of patients.data ?? []) map.set(patient.id, fullName(patient))
    return map
  }, [patients.data])

  const confirmed = (appointments.data ?? []).filter((item) => item.status === 'CONFIRMED').length
  const loading = patients.loading && appointments.loading && notifications.loading
  const errors = [patients.error, appointments.error, notifications.error].filter(Boolean) as string[]
  const latest = [...(appointments.data ?? [])].sort((a, b) => b.dateTime.localeCompare(a.dateTime)).slice(0, 5)

  return (
    <>
      <PageHeader
        title="Panel de control"
        description="Resumen del sistema distribuido de reservas y notificación de citas."
        actions={
          <>
            <Link to="/citas/nueva" className={buttonPrimary}>
              + Reservar cita
            </Link>
            <Link
              to="/pacientes/nuevo"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              + Nuevo paciente
            </Link>
          </>
        }
      />

      {errors.length > 0 && (
        <div className="mb-6 space-y-2">
          {errors.map((message) => (
            <Banner key={message} tone="error" title="No se pudieron cargar los datos">
              {message}
            </Banner>
          ))}
        </div>
      )}

      {loading ? (
        <Card>
          <Spinner label="Consultando microservicios…" />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Pacientes"
              value={patients.data?.length ?? '—'}
              hint="patient-service · 8081"
              accent="teal"
            />
            <StatCard
              label="Citas totales"
              value={appointments.data?.length ?? '—'}
              hint="appointment-service · 8082"
              accent="sky"
            />
            <StatCard label="Citas confirmadas" value={confirmed} hint="Ocupan turno de agenda" accent="amber" />
            <StatCard
              label="Notificaciones"
              value={notifications.data?.length ?? '—'}
              hint="notification-service · 8083"
              accent="violet"
            />
          </div>

          <Card className="mt-6">
            <CardHeader
              title="Últimas citas"
              description="Las 5 citas con fecha más reciente"
              actions={
                <Link to="/citas" className="text-sm font-semibold text-teal-700 hover:text-teal-900">
                  Ver todas →
                </Link>
              }
            />
            {latest.length === 0 ? (
              <EmptyState
                title="Todavía no hay citas"
                description="Reserva la primera cita para verla aquí."
                action={
                  <Link to="/citas/nueva" className={`${buttonPrimary} mt-2`}>
                    Reservar cita
                  </Link>
                }
              />
            ) : (
              <Table>
                <THead>
                  <Tr>
                    <Th>Paciente</Th>
                    <Th>Médico</Th>
                    <Th>Fecha y hora</Th>
                    <Th>Estado</Th>
                  </Tr>
                </THead>
                <TBody>
                  {latest.map((appointment) => (
                    <Tr key={appointment.id}>
                      <Td className="font-medium text-slate-800">
                        {namesById.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`}
                      </Td>
                      <Td>{appointment.doctorName}</Td>
                      <Td className="whitespace-nowrap tabular-nums">{formatDateTime(appointment.dateTime)}</Td>
                      <Td>
                        <Badge tone={appointment.status === 'CONFIRMED' ? 'green' : 'slate'}>
                          {appointment.status === 'CONFIRMED' ? 'Confirmada' : 'Cancelada'}
                        </Badge>
                      </Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </>
      )}
    </>
  )
}
