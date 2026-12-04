import { CalendarDays, CalendarX2, Eye, LayoutList, Plus, RefreshCw, Search, X } from 'lucide-react'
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
import { useAuth } from '../lib/auth'
import { parseLocalDateTime, startOfWeek } from '../lib/calendar'
import { formatDateTime, fullName } from '../lib/format'
import type { Appointment } from '../types'

type View = 'table' | 'week'
type StatusFilter = 'UPCOMING' | 'ALL' | 'CANCELLED'

export function AppointmentsPage() {
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const role = user?.role ?? 'ADMIN'

  const initialPatient = Number(params.get('patient'))
  const [patientFilter, setPatientFilter] = useState<number | ''>(
    Number.isInteger(initialPatient) && initialPatient > 0 ? initialPatient : '',
  )
  const effectivePatientFilter = role === 'PATIENT' ? (user?.patientId ?? '') : patientFilter

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [view, setView] = useState<View>('table')
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()))
  const [detail, setDetail] = useState<Appointment | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null)
  const [cancelling, setCancelling] = useState(false)

  const patients = useAsync((signal) => listPatients(signal), [])
  const appointments = useAsync(
    (signal) => listAppointments(effectivePatientFilter === '' ? undefined : effectivePatientFilter, signal),
    [effectivePatientFilter],
  )

  const patientNames = useMemo(() => {
    const map = new Map<number, string>()
    for (const patient of patients.data ?? []) map.set(patient.id, fullName(patient))
    return map
  }, [patients.data])

  const roleScopedList = useMemo(() => {
    const base = appointments.data ?? []
    if (role === 'DOCTOR' && user?.doctorName) {
      return base.filter((item) => item.doctorName === user.doctorName)
    }
    if (role === 'PATIENT' && user?.patientId) {
      return base.filter((item) => item.patientId === user.patientId)
    }
    return base
  }, [appointments.data, role, user?.doctorName, user?.patientId])

  const filteredList = useMemo(() => {
    const term = searchQuery.trim().toLowerCase()
    return roleScopedList.filter((appointment) => {
      if (statusFilter === 'CANCELLED' && appointment.status !== 'CANCELLED') return false
      if (statusFilter === 'UPCOMING') {
        const appointmentDate = parseLocalDateTime(appointment.dateTime)
        if (
          appointment.status !== 'CONFIRMED' ||
          Number.isNaN(appointmentDate.getTime()) ||
          appointmentDate.getTime() < Date.now()
        ) {
          return false
        }
      }
      if (!term) return true
      const patient = patientNames.get(appointment.patientId) ?? ''
      return [patient, appointment.doctorName, appointment.reason, `#${appointment.id}`]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [roleScopedList, patientNames, searchQuery, statusFilter])

  const hasClientFilter = statusFilter !== 'ALL' || searchQuery.trim().length > 0
  const hasAnyFilter = (role === 'ADMIN' && patientFilter !== '') || hasClientFilter
  const newAppointmentHref =
    role === 'ADMIN' && patientFilter !== '' ? `/citas/nueva?patient=${patientFilter}` : '/citas/nueva'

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

  const rawList = roleScopedList

  function clearAllFilters() {
    if (role === 'ADMIN') changePatient('')
    setStatusFilter('ALL')
    setSearchQuery('')
  }

  return (
    <>
      <PageHeader
        eyebrow="Agenda"
        title={role === 'PATIENT' ? 'Mis citas' : role === 'DOCTOR' ? 'Mi agenda' : 'Citas'}
        description={
          role === 'PATIENT'
            ? 'Consulta tus próximas consultas médicas, revisa el detalle o cancela si lo necesitas.'
            : role === 'DOCTOR'
              ? `Consultas asignadas a ${user?.name ?? 'tu perfil'}.`
              : 'Consulta, filtra y administra las citas reservadas.'
        }
        actions={
          <Link to={newAppointmentHref} className={buttonClass('primary')}>
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Reservar cita
          </Link>
        }
      />

      {(appointments.error || patients.error) && (
        <div className="mb-4 space-y-2">
          {appointments.error && (
            <InlineAlert tone="error" title="No se pudo cargar la agenda">
              {appointments.error}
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
          title={
            hasClientFilter
              ? `${filteredList.length} de ${rawList.length} ${rawList.length === 1 ? 'cita' : 'citas'}`
              : `${rawList.length} ${rawList.length === 1 ? 'cita' : 'citas'}`
          }
          description={
            patientFilter === ''
              ? 'Filtra por paciente, estado o búsqueda, o cambia entre tabla y semana.'
              : `Filtrando por ${patientNames.get(patientFilter) ?? `paciente #${patientFilter}`}.`
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted/70" />
                <input
                  type="search"
                  aria-label="Buscar citas por médico, paciente o motivo"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Médico, motivo o paciente"
                  className="w-44 rounded-md border border-line bg-surface py-1.5 pl-8 pr-2.5 text-[13px] text-ink outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/15 sm:w-48"
                />
              </div>

              {role === 'ADMIN' && (
                <select
                  aria-label="Filtrar por paciente"
                  value={patientFilter}
                  onChange={(event) => changePatient(event.target.value)}
                  disabled={patients.loading}
                  className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                >
                  <option value="">Todos los pacientes</option>
                  {(patients.data ?? []).map((patient) => (
                    <option key={patient.id} value={patient.id}>
                      {fullName(patient)}
                    </option>
                  ))}
                </select>
              )}

              <div role="group" aria-label="Filtrar citas por estado" className="flex rounded-md border border-line bg-elevated p-0.5">
                {([
                  ['UPCOMING', 'Próximas'],
                  ['ALL', 'Todas'],
                  ['CANCELLED', 'Canceladas'],
                ] as const).map(([value, label]) => {
                  const active = statusFilter === value
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(value)}
                      className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active ? 'bg-surface text-brand shadow-sm' : 'text-muted hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpiar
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
                onClick={() => {
                  appointments.reload()
                  if (patients.error) patients.reload()
                }}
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
        ) : filteredList.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={
              rawList.length > 0
                ? 'Sin coincidencias con los filtros'
                : patientFilter === ''
                  ? 'No hay citas agendadas'
                  : 'Este paciente no tiene citas'
            }
            description={
              rawList.length > 0
                ? 'Prueba cambiando la búsqueda o el filtro de estado.'
                : patientFilter === ''
                  ? 'Todavía no hay citas registradas.'
                  : 'No hay citas registradas para este paciente.'
            }
            action={
              rawList.length > 0 ? (
                <Button variant="secondary" size="sm" onClick={clearAllFilters} className="mt-1">
                  Limpiar filtros
                </Button>
              ) : (
                <Link to={newAppointmentHref} className={buttonClass('primary', 'sm', 'mt-1')}>
                  Reservar cita
                </Link>
              )
            }
          />
        ) : view === 'week' ? (
          <WeekCalendar
            appointments={filteredList}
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
              {filteredList.map((appointment) => {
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
                    <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                      <p className="min-w-0 flex-1 truncate text-xs text-muted" title={appointment.reason}>
                        {appointment.reason}
                      </p>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setDetail(appointment)}
                          aria-label={`Ver detalle de cita #${appointment.id}`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detalle
                        </Button>
                        {confirmed && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setCancelTarget(appointment)}
                            aria-label={`Cancelar cita #${appointment.id}`}
                          >
                            Cancelar
                          </Button>
                        )}
                      </div>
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
                    <Th className="text-right">Acciones</Th>
                  </Tr>
                </THead>
                <TBody>
                  {filteredList.map((appointment) => {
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
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setDetail(appointment)}
                              aria-label={`Ver detalle de cita #${appointment.id}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Detalle
                            </Button>
                            {appointment.status === 'CONFIRMED' && (
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => setCancelTarget(appointment)}
                                aria-label={`Cancelar cita #${appointment.id}`}
                              >
                                Cancelar
                              </Button>
                            )}
                          </div>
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
