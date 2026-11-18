import { CalendarDays, CalendarX2, LayoutList, Plus, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { cancelAppointment, listAppointments } from '../api/appointments'
import { errorMessage } from '../api/http'
import { listPatients } from '../api/patients'
import { Avatar } from '../components/Avatar'
import { Badge } from '../components/Badge'
import { Button, buttonClass } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState, InlineAlert, TableSkeleton } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { PageHeader } from '../components/PageHeader'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { WeekCalendar } from '../components/WeekCalendar'
import { useAsync } from '../hooks/useAsync'
import { startOfWeek } from '../lib/calendar'
import { formatDateTime, fullName } from '../lib/format'
import type { Appointment } from '../types'

type View = 'table' | 'week'

export function AppointmentsPage() {
  const [params, setParams] = useSearchParams()

  const initialPatient = Number(params.get('patient'))
  const [patientFilter, setPatientFilter] = useState<number | ''>(
    Number.isInteger(initialPatient) && initialPatient > 0 ? initialPatient : '',
  )
  const [view, setView] = useState<View>('table')
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()))
  const [detail, setDetail] = useState<Appointment | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null)
  const [cancelling, setCancelling] = useState(false)

  const patients = useAsync(() => listPatients(), [])
  const appointments = useAsync(
    () => listAppointments(patientFilter === '' ? undefined : patientFilter),
    [patientFilter],
  )

  const patientNames = useMemo(() => {
    const map = new Map<number, string>()
    for (const patient of patients.data ?? []) map.set(patient.id, fullName(patient))
    return map
  }, [patients.data])

  function changePatient(value: string) {
    const next = value === '' ? '' : Number(value)
    setPatientFilter(next)
    if (next === '') setParams({}, { replace: true })
    else setParams({ patient: String(next) }, { replace: true })
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      await cancelAppointment(cancelTarget.id)
      toast.success('Cita cancelada', {
        description: `La cita #${cancelTarget.id} quedó como CANCELLED y el turno fue liberado.`,
      })
      setCancelTarget(null)
      setDetail(null)
      appointments.reload()
    } catch (cause) {
      toast.error('No se pudo cancelar la cita', { description: errorMessage(cause) })
    } finally {
      setCancelling(false)
    }
  }

  const list = appointments.data ?? []

  return (
    <>
      <PageHeader
        eyebrow="appointment-service"
        title="Citas"
        description="Agenda con validación de paciente vía OpenFeign y regla anti-solapamiento de médico y paciente."
        actions={
          <Link to="/citas/nueva" className={buttonClass('primary')}>
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Reservar cita
          </Link>
        }
      />

      {appointments.error && (
        <div className="mb-4">
          <InlineAlert tone="error" title="No se pudo cargar la agenda">
            {appointments.error}
          </InlineAlert>
        </div>
      )}

      <Card>
        <CardHeader
          title={`${list.length} cita(s)`}
          description="Alterna entre tabla y calendario semanal"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={patientFilter}
                onChange={(event) => changePatient(event.target.value)}
                className="rounded-xl border border-line bg-elevated/40 px-3 py-1.5 text-sm text-ink outline-none transition focus:border-brand/50 focus:ring-4 focus:ring-brand/10"
              >
                <option value="">Todos los pacientes</option>
                {(patients.data ?? []).map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {fullName(patient)}
                  </option>
                ))}
              </select>

              <div className="flex rounded-xl border border-line bg-elevated/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setView('table')}
                  title="Vista tabla"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    view === 'table' ? 'bg-brand/15 text-brand' : 'text-muted hover:text-ink'
                  }`}
                >
                  <LayoutList className="h-3.5 w-3.5" />
                  Tabla
                </button>
                <button
                  type="button"
                  onClick={() => setView('week')}
                  title="Vista semanal"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    view === 'week' ? 'bg-brand/15 text-brand' : 'text-muted hover:text-ink'
                  }`}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Semana
                </button>
              </div>

              <button
                type="button"
                onClick={appointments.reload}
                title="Recargar"
                aria-label="Recargar"
                className="rounded-xl border border-line bg-elevated/40 p-2 text-muted transition-colors hover:border-brand/30 hover:text-ink"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>
          }
        />

        {appointments.loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={patientFilter === '' ? 'No hay citas agendadas' : 'Este paciente no tiene citas'}
            description="Las citas viven en H2 en memoria: se reinician cuando el servicio arranca de nuevo."
            action={
              <Link to="/citas/nueva" className={buttonClass('primary', 'sm', 'mt-1')}>
                Reservar cita
              </Link>
            }
          />
        ) : view === 'week' ? (
          <WeekCalendar
            appointments={list}
            patientNames={patientNames}
            weekStart={weekStart}
            onPrevWeek={() => setWeekStart((current) => new Date(current.getFullYear(), current.getMonth(), current.getDate() - 7))}
            onNextWeek={() => setWeekStart((current) => new Date(current.getFullYear(), current.getMonth(), current.getDate() + 7))}
            onToday={() => setWeekStart(startOfWeek(new Date()))}
            onSelect={setDetail}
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
              {list.map((appointment) => {
                const name = patientNames.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`
                return (
                  <Tr key={appointment.id}>
                    <Td>
                      <span className="rounded-md border border-line bg-elevated/50 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted">
                        #{appointment.id}
                      </span>
                    </Td>
                    <Td>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={name} size="sm" />
                        <span className="truncate font-medium text-ink">{name}</span>
                      </span>
                    </Td>
                    <Td className="text-muted">{appointment.doctorName}</Td>
                    <Td className="whitespace-nowrap font-mono text-xs tabular-nums text-muted">
                      {formatDateTime(appointment.dateTime)}
                    </Td>
                    <Td className="max-w-48">
                      <span className="block truncate text-muted" title={appointment.reason}>
                        {appointment.reason}
                      </span>
                    </Td>
                    <Td>
                      <Badge tone={appointment.status === 'CONFIRMED' ? 'success' : 'neutral'}>
                        {appointment.status === 'CONFIRMED' ? 'Confirmada' : 'Cancelada'}
                      </Badge>
                    </Td>
                    <Td className="text-right">
                      {appointment.status === 'CONFIRMED' ? (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(appointment)}
                          className="rounded-lg border border-rose-500/25 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition-colors hover:border-rose-500/50 hover:bg-rose-500/10"
                        >
                          Cancelar
                        </button>
                      ) : (
                        <span className="text-xs text-muted/40">—</span>
                      )}
                    </Td>
                  </Tr>
                )
              })}
            </TBody>
          </Table>
        )}
      </Card>

      {/* Detalle desde el calendario */}
      <Modal
        open={detail !== null}
        title={detail ? `Cita #${detail.id}` : 'Cita'}
        description={detail ? formatDateTime(detail.dateTime) : undefined}
        onClose={() => setDetail(null)}
        footer={
          detail ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => setDetail(null)}>
                Cerrar
              </Button>
              {detail.status === 'CONFIRMED' && (
                <Button variant="danger" size="sm" onClick={() => setCancelTarget(detail)}>
                  Cancelar cita
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {detail && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-muted">Paciente</dt>
              <dd className="mt-0.5 font-medium text-ink">
                {patientNames.get(detail.patientId) ?? `Paciente #${detail.patientId}`}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-muted">Médico</dt>
              <dd className="mt-0.5 font-medium text-ink">{detail.doctorName}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11px] uppercase tracking-wider text-muted">Motivo</dt>
              <dd className="mt-0.5 text-muted">{detail.reason}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-muted">Estado</dt>
              <dd className="mt-1">
                <Badge tone={detail.status === 'CONFIRMED' ? 'success' : 'neutral'}>
                  {detail.status === 'CONFIRMED' ? 'Confirmada' : 'Cancelada'}
                </Badge>
              </dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="Cancelar cita"
        description={
          cancelTarget
            ? `La cita #${cancelTarget.id} con ${cancelTarget.doctorName} pasará a estado CANCELLED y el horario quedará libre para volver a reservarse.`
            : ''
        }
        confirmLabel="Sí, cancelar"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </>
  )
}
