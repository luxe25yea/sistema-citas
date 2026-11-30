import { CalendarDays, CalendarX2, LayoutList, Plus, RefreshCw, X } from 'lucide-react'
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
        description: `La cita #${cancelTarget.id} se canceló y el horario quedó disponible.`,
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
        eyebrow="Agenda"
        title="Citas"
        description="Consulta, filtra y administra las citas reservadas."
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
          title={`${list.length} ${list.length === 1 ? 'cita' : 'citas'}`}
          description={
            patientFilter === ''
              ? 'Filtra por paciente o cambia entre tabla y semana.'
              : `Filtrando por ${patientNames.get(patientFilter) ?? `paciente #${patientFilter}`}.`
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar por paciente"
                value={patientFilter}
                onChange={(event) => changePatient(event.target.value)}
                disabled={patients.loading}
                className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
              >
                <option value="">Todos los pacientes</option>
                {(patients.data ?? []).map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {fullName(patient)}
                  </option>
                ))}
              </select>

              {patientFilter !== '' && (
                <button
                  type="button"
                  onClick={() => changePatient('')}
                  className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                  Quitar filtro
                </button>
              )}

              <div className="flex rounded-md border border-line bg-elevated p-0.5">
                <button
                  type="button"
                  onClick={() => setView('table')}
                  title="Vista tabla"
                  aria-pressed={view === 'table'}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    view === 'table' ? 'bg-surface text-brand shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  <LayoutList className="h-3.5 w-3.5" />
                  Tabla
                </button>
                <button
                  type="button"
                  onClick={() => setView('week')}
                  title="Vista semanal"
                  aria-pressed={view === 'week'}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    view === 'week' ? 'bg-surface text-brand shadow-sm' : 'text-muted hover:text-ink'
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
                disabled={appointments.loading}
                className="rounded-md border border-line bg-surface p-2 text-muted transition-colors hover:bg-elevated hover:text-ink disabled:cursor-wait disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${appointments.loading ? 'animate-spin' : ''}`} />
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
            description={
              patientFilter === ''
                ? 'Todavía no hay citas registradas.'
                : 'No hay citas registradas para este paciente.'
            }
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
          <>
            <ul className="divide-y divide-[var(--line)] sm:hidden">
              {list.map((appointment) => {
                const name = patientNames.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`
                const confirmed = appointment.status === 'CONFIRMED'
                return (
                  <li key={appointment.id} className="space-y-2.5 px-4 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold tabular-nums text-brand">
                          {formatDateTime(appointment.dateTime)}
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold text-ink">{name}</p>
                        <p className="truncate text-xs text-muted">{appointment.doctorName}</p>
                      </div>
                      <Badge tone={confirmed ? 'success' : 'neutral'}>
                        {confirmed ? 'Confirmada' : 'Cancelada'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
                      <p className="min-w-0 truncate text-xs text-muted" title={appointment.reason}>
                        {appointment.reason}
                      </p>
                      {confirmed && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(appointment)}
                          aria-label={`Cancelar cita #${appointment.id}`}
                          className="shrink-0 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 [data-theme=dark]:border-rose-500/30 [data-theme=dark]:bg-rose-500/10 [data-theme=dark]:text-rose-300 [data-theme=dark]:hover:bg-rose-500/20"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="hidden sm:block">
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
                              aria-label={`Cancelar cita #${appointment.id}`}
                              className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 [data-theme=dark]:border-rose-500/30 [data-theme=dark]:bg-rose-500/10 [data-theme=dark]:text-rose-300 [data-theme=dark]:hover:bg-rose-500/20"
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
            </div>
          </>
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
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setCancelTarget(detail)
                    setDetail(null)
                  }}
                >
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
            ? `Se cancelará la cita #${cancelTarget.id} con ${cancelTarget.doctorName}. El horario quedará disponible para otra reserva.`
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
