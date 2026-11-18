import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { cancelAppointment, listAppointments } from '../api/appointments'
import { errorMessage } from '../api/http'
import { listPatients } from '../api/patients'
import { Badge } from '../components/Badge'
import { Card, CardHeader } from '../components/Card'
import { Banner, EmptyState, Spinner } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime, fullName } from '../lib/format'

interface FlashState {
  flash?: string
}

export function AppointmentsPage() {
  const location = useLocation()
  const flash = (location.state as FlashState | null)?.flash
  const [flashVisible, setFlashVisible] = useState(Boolean(flash))

  const [patientFilter, setPatientFilter] = useState<number | ''>('')
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const patients = useAsync(() => listPatients(), [])
  const appointments = useAsync(
    () => listAppointments(patientFilter === '' ? undefined : patientFilter),
    [patientFilter],
  )

  const namesById = useMemo(() => {
    const map = new Map<number, string>()
    for (const patient of patients.data ?? []) map.set(patient.id, fullName(patient))
    return map
  }, [patients.data])

  async function handleCancel(id: number) {
    const confirmed = window.confirm(`¿Cancelar la cita #${id}? El turno quedará liberado.`)
    if (!confirmed) return

    setCancellingId(id)
    setActionError(null)
    try {
      await cancelAppointment(id)
      appointments.reload()
    } catch (cause) {
      setActionError(errorMessage(cause))
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Citas"
        description="Agenda del appointment-service, con validación de paciente y control de conflictos."
        actions={
          <Link
            to="/citas/nueva"
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            + Reservar cita
          </Link>
        }
      />

      {flashVisible && flash && (
        <div className="mb-4">
          <Banner tone="success" title="Cita reservada" onClose={() => setFlashVisible(false)}>
            {flash}
          </Banner>
        </div>
      )}

      {actionError && (
        <div className="mb-4">
          <Banner tone="error" title="No se pudo cancelar la cita" onClose={() => setActionError(null)}>
            {actionError}
          </Banner>
        </div>
      )}

      {appointments.error && (
        <div className="mb-4">
          <Banner tone="error" title="No se pudo cargar la agenda">
            {appointments.error}
          </Banner>
        </div>
      )}

      <Card>
        <CardHeader
          title={`${appointments.data?.length ?? 0} cita(s)`}
          description="Filtra por paciente para ver su agenda"
          actions={
            <div className="flex items-center gap-2">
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
              <button
                type="button"
                onClick={appointments.reload}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                ⟳
              </button>
            </div>
          }
        />

        {appointments.loading ? (
          <Spinner label="Cargando agenda…" />
        ) : (appointments.data ?? []).length === 0 ? (
          <EmptyState
            title={patientFilter === '' ? 'No hay citas agendadas' : 'Este paciente no tiene citas'}
            description="Las citas se guardan en memoria (H2 create-drop): se pierden al reiniciar el servicio."
            action={
              <Link
                to="/citas/nueva"
                className="mt-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Reservar cita
              </Link>
            }
          />
        ) : (
          <Table>
            <THead>
              <Tr>
                <Th className="w-16">ID</Th>
                <Th>Paciente</Th>
                <Th>Médico</Th>
                <Th>Fecha y hora</Th>
                <Th>Motivo</Th>
                <Th>Estado</Th>
                <Th className="text-right">Acción</Th>
              </Tr>
            </THead>
            <TBody>
              {(appointments.data ?? []).map((appointment) => (
                <Tr key={appointment.id}>
                  <Td className="tabular-nums text-slate-400">#{appointment.id}</Td>
                  <Td className="font-medium text-slate-800">
                    {namesById.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`}
                  </Td>
                  <Td>{appointment.doctorName}</Td>
                  <Td className="whitespace-nowrap tabular-nums">{formatDateTime(appointment.dateTime)}</Td>
                  <Td className="max-w-48 truncate" >
                    <span title={appointment.reason}>{appointment.reason}</span>
                  </Td>
                  <Td>
                    <Badge tone={appointment.status === 'CONFIRMED' ? 'green' : 'slate'}>
                      {appointment.status === 'CONFIRMED' ? 'Confirmada' : 'Cancelada'}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    {appointment.status === 'CONFIRMED' ? (
                      <button
                        type="button"
                        onClick={() => handleCancel(appointment.id)}
                        disabled={cancellingId === appointment.id}
                        className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                      >
                        {cancellingId === appointment.id ? 'Cancelando…' : 'Cancelar'}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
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
