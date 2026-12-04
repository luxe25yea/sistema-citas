import { ArrowUpRight, CalendarDays, MessageSquareText, Plus, RefreshCw, Stethoscope, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { cancelAppointment, listAppointments } from '../api/appointments'
import { errorMessage } from '../api/http'
import { listNotifications } from '../api/notifications'
import { listPatients } from '../api/patients'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { InlineAlert, Skeleton } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { useAuth } from '../lib/auth'
import { addDays, dayKey, parseLocalDateTime, startOfDay } from '../lib/calendar'
import { chartPalette } from '../lib/chartTheme'
import { CLINIC_DOCTORS } from '../lib/demoData'
import { formatDateTime, formatLongDate, fullName } from '../lib/format'
import { useTheme } from '../lib/theme'
import type { Appointment } from '../types'

const DAY_FORMAT = new Intl.DateTimeFormat('es-MX', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
})

const TIME_FORMAT = new Intl.DateTimeFormat('es-MX', {
  hour: '2-digit',
  minute: '2-digit',
})

export function Dashboard() {
  const { theme } = useTheme()
  const { user } = useAuth()
  const palette = chartPalette(theme)
  const [detail, setDetail] = useState<Appointment | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null)
  const [cancelling, setCancelling] = useState(false)

  const role = user?.role ?? 'ADMIN'
  const patients = useAsync((signal) => listPatients(signal), [])
  const appointments = useAsync(
    (signal) => listAppointments(role === 'PATIENT' ? user?.patientId : undefined, signal),
    [role, user?.patientId],
  )
  const notifications = useAsync(
    (signal) =>
      role === 'DOCTOR'
        ? Promise.resolve([])
        : listNotifications(role === 'PATIENT' ? { patientId: user?.patientId } : {}, signal),
    [role, user?.patientId],
  )

  const namesById = useMemo(() => {
    const map = new Map<number, string>()
    for (const patient of patients.data ?? []) map.set(patient.id, fullName(patient))
    return map
  }, [patients.data])

  const scopedAppointments = useMemo(() => {
    const list = appointments.data ?? []
    if (role === 'DOCTOR' && user?.doctorName) {
      return list.filter((item) => item.doctorName === user.doctorName)
    }
    if (role === 'PATIENT' && user?.patientId) {
      return list.filter((item) => item.patientId === user.patientId)
    }
    return list
  }, [appointments.data, role, user?.doctorName, user?.patientId])

  const stats = useMemo(() => {
    const confirmed = scopedAppointments.filter((item) => item.status === 'CONFIRMED').length
    const cancelled = scopedAppointments.filter((item) => item.status === 'CANCELLED').length
    const uniquePatients = new Set(scopedAppointments.map((item) => item.patientId)).size
    return {
      total: scopedAppointments.length,
      confirmed,
      cancelled,
      uniquePatients,
    }
  }, [scopedAppointments])

  const appointmentSchedule = useMemo(() => {
    const now = new Date()
    const today = startOfDay(now)
    const todayKey = dayKey(today)
    const days = Array.from({ length: 7 }, (_, index) => addDays(today, index))
    const counts = new Map(days.map((date) => [dayKey(date), 0]))
    const upcoming: Appointment[] = []
    const todayAppointments: Appointment[] = []

    for (const appointment of scopedAppointments) {
      if (appointment.status !== 'CONFIRMED') continue

      const date = parseLocalDateTime(appointment.dateTime)
      if (Number.isNaN(date.getTime())) continue

      const key = dayKey(date)
      if (date.getTime() >= now.getTime()) upcoming.push(appointment)
      if (counts.has(key)) {
        counts.set(key, (counts.get(key) ?? 0) + 1)
        if (key === todayKey) todayAppointments.push(appointment)
      }
    }

    upcoming.sort((a, b) => a.dateTime.localeCompare(b.dateTime))
    todayAppointments.sort((a, b) => a.dateTime.localeCompare(b.dateTime))

    return {
      upcoming: upcoming.slice(0, 5),
      todayAppointments,
      dailyCounts: days.map((date) => ({
        key: dayKey(date),
        label: DAY_FORMAT.format(date),
        isToday: dayKey(date) === todayKey,
        count: counts.get(dayKey(date)) ?? 0,
      })),
    }
  }, [scopedAppointments])

  const notificationData = useMemo(() => {
    const today = startOfDay(new Date())
    const counts = new Map<string, number>()
    for (const notification of notifications.data ?? []) {
      const createdAt = new Date(notification.createdAt)
      if (Number.isNaN(createdAt.getTime())) continue
      const key = dayKey(createdAt)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(today, index - 6)
      return {
        day: `${date.getDate()}/${date.getMonth() + 1}`,
        notificaciones: counts.get(dayKey(date)) ?? 0,
      }
    })
  }, [notifications.data])

  const errors = Array.from(
    new Set([patients.error, appointments.error, notifications.error].filter((msg): msg is string => Boolean(msg))),
  )
  const appointmentsToday = appointmentSchedule.dailyCounts.find((day) => day.isToday)?.count ?? 0
  const dashboardAppointments = role === 'DOCTOR'
    ? appointmentSchedule.todayAppointments
    : appointmentSchedule.upcoming

  function retryFailed() {
    if (patients.error) patients.reload()
    if (appointments.error) appointments.reload()
    if (notifications.error) notifications.reload()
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

  const tooltipStyle = {
    background: palette.tooltipBg,
    border: `1px solid ${palette.tooltipBorder}`,
    borderRadius: 6,
    fontSize: 12,
    color: palette.text,
    boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
  }

  const heroTitle =
    role === 'PATIENT'
      ? `Hola, ${user?.name.split(' ')[0] ?? 'paciente'}`
      : role === 'DOCTOR'
        ? `Consulta · ${user?.name ?? 'Médico'}`
        : 'Agenda de hoy'

  const heroDescription = appointments.loading
    ? 'Cargando las citas confirmadas.'
    : appointments.error
      ? 'No pudimos consultar la agenda.'
      : role === 'PATIENT'
        ? appointmentSchedule.upcoming.length > 0
          ? `Tienes ${appointmentSchedule.upcoming.length} ${appointmentSchedule.upcoming.length === 1 ? 'cita confirmada' : 'citas confirmadas'} próximamente.`
          : 'No tienes citas próximas. Puedes reservar una nueva en cualquier momento.'
        : appointmentsToday > 0
          ? `Hay ${appointmentsToday} ${appointmentsToday === 1 ? 'cita confirmada' : 'citas confirmadas'} para hoy${role === 'DOCTOR' ? ' en tu consulta' : ''}.`
          : 'Hoy no hay citas confirmadas. Las próximas atenciones aparecerán aquí.'

  return (
    <div className="space-y-5">
      <section className="dashboard-hero grid gap-6 rounded-lg px-5 py-6 sm:px-7 sm:py-7 lg:grid-cols-[minmax(0,1fr)_13rem] lg:items-end">
        <div>
          <p className="text-sm font-medium text-[#c7ddd3]">
            {formatLongDate()}
            {role === 'DOCTOR' && user?.specialty ? ` · ${user.specialty}` : ''}
          </p>
          <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#fffdf8] sm:text-4xl">
            {heroTitle}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#e2e8dc]">{heroDescription}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {role === 'DOCTOR' ? (
              <>
                <Link
                  to="/citas"
                  className="inline-flex items-center gap-2 rounded-md bg-[#f2eee4] px-4 py-2.5 text-[13px] font-semibold text-[#205e56] transition-colors hover:bg-white"
                >
                  <CalendarDays className="h-4 w-4" />
                  Abrir mi agenda
                </Link>
                <Link
                  to="/pacientes"
                  className="inline-flex items-center gap-2 rounded-md border border-white/25 px-4 py-2.5 text-[13px] font-medium text-[#fffdf8] transition-colors hover:bg-white/10"
                >
                  <UserPlus className="h-4 w-4" />
                  Ver pacientes
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/citas/nueva"
                  className="inline-flex items-center gap-2 rounded-md bg-[#f2eee4] px-4 py-2.5 text-[13px] font-semibold text-[#205e56] transition-colors hover:bg-white"
                >
                  <Plus className="h-4 w-4" />
                  Agendar cita
                </Link>
                {role === 'ADMIN' ? (
                  <Link
                    to="/pacientes/nuevo"
                    className="inline-flex items-center gap-2 rounded-md border border-white/25 px-4 py-2.5 text-[13px] font-medium text-[#fffdf8] transition-colors hover:bg-white/10"
                  >
                    <UserPlus className="h-4 w-4" />
                    Registrar paciente
                  </Link>
                ) : (
                  <Link
                    to="/citas"
                    className="inline-flex items-center gap-2 rounded-md border border-white/25 px-4 py-2.5 text-[13px] font-medium text-[#fffdf8] transition-colors hover:bg-white/10"
                  >
                    <CalendarDays className="h-4 w-4" />
                    Ver mis citas
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
        <div className="dashboard-hero-date flex flex-col items-start gap-1 border-t pt-4 lg:block lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <p className="text-xs font-medium text-[#c7ddd3]">
            {role === 'PATIENT' ? 'Próximas citas' : 'Atenciones de hoy'}
          </p>
          <p className="font-display text-5xl font-semibold leading-none tabular-nums text-[#fffdf8] sm:text-6xl">
            {appointments.loading || appointments.error
              ? '—'
              : role === 'PATIENT'
                ? appointmentSchedule.upcoming.length
                : appointmentsToday}
          </p>
          <p className="text-xs text-[#e2e8dc]">
            {role === 'PATIENT'
              ? appointmentSchedule.upcoming.length === 1
                ? 'cita confirmada'
                : 'citas confirmadas'
              : appointmentsToday === 1
                ? 'cita confirmada'
                : 'citas confirmadas'}
          </p>
        </div>
      </section>

      {errors.length > 0 && (
        <div className="space-y-2">
          {errors.map((message, index) => (
            <InlineAlert key={`${index}-${message}`} tone="error" title="No se pudieron cargar todos los datos">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{message}</span>
                {index === 0 && (
                  <Button variant="secondary" size="sm" onClick={retryFailed}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reintentar
                  </Button>
                )}
              </div>
            </InlineAlert>
          ))}
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,0.82fr)]">
        <Card>
          <CardHeader
            title={
              role === 'PATIENT'
                ? 'Tus próximas citas'
                : role === 'DOCTOR'
                  ? 'Consultas de hoy'
                  : 'Lo que sigue en consulta'
            }
            description={
              role === 'PATIENT'
                ? 'Haz clic en una cita para ver los detalles.'
                : role === 'DOCTOR'
                  ? 'Tu agenda de hoy, ordenada por hora.'
                  : 'Las próximas citas confirmadas, por horario.'
            }
            actions={
              <Link to="/citas" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                {role === 'PATIENT' ? 'Ver todas' : 'Abrir agenda'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {appointments.loading ? (
            <div className="space-y-3 px-5 py-5">
              {Array.from({ length: role === 'DOCTOR' ? 3 : 4 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-full" />
              ))}
            </div>
          ) : dashboardAppointments.length === 0 ? (
            <div className="px-6 py-9 sm:px-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-elevated text-brand">
                <CalendarDays className="h-5 w-5" strokeWidth={1.7} />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-ink">
                {role === 'DOCTOR' ? 'Hoy no tienes consultas confirmadas.' : 'La agenda está en calma.'}
              </h2>
              <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                {role === 'DOCTOR'
                  ? 'Las próximas atenciones aparecerán aquí cuando se confirme una cita para hoy.'
                  : 'No hay próximas citas confirmadas. Cuando reserves la siguiente, la verás aquí.'}
              </p>
              <Link
                to={role === 'DOCTOR' ? '/citas' : '/citas/nueva'}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-strong [data-theme=dark]:text-[#11221e]"
              >
                {role === 'DOCTOR' ? <CalendarDays className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                {role === 'DOCTOR' ? 'Abrir agenda' : 'Agendar la siguiente'}
              </Link>
            </div>
          ) : role === 'DOCTOR' ? (
            <ol className="divide-y divide-[var(--line)]">
              {appointmentSchedule.todayAppointments.map((appointment) => {
                const date = parseLocalDateTime(appointment.dateTime)
                const patientName = namesById.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`
                return (
                  <li key={appointment.id} className="flex items-start gap-4 px-5 py-4">
                    <time
                      dateTime={appointment.dateTime}
                      className="w-16 shrink-0 pt-0.5 font-mono text-sm font-semibold tabular-nums text-brand"
                    >
                      {TIME_FORMAT.format(date)}
                    </time>
                    <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{patientName}</p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{appointment.reason}</p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDetail(appointment)}
                      aria-label={`Ver detalle de la cita de ${patientName} a las ${TIME_FORMAT.format(date)}`}
                    >
                      Ver detalle
                    </Button>
                  </li>
                )
              })}
            </ol>
          ) : (
            <Table>
              <THead>
                <Tr>
                  <Th>Fecha y hora</Th>
                  {role !== 'PATIENT' && <Th>Paciente</Th>}
                  <Th>Médico</Th>
                  <Th className="text-right">Detalle</Th>
                </Tr>
              </THead>
              <TBody>
                {dashboardAppointments.map((appointment) => {
                  const name = namesById.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`
                  return (
                    <Tr key={appointment.id}>
                      <Td className="whitespace-nowrap text-xs font-medium tabular-nums text-muted">
                        {formatDateTime(appointment.dateTime)}
                      </Td>
                      {role !== 'PATIENT' && <Td className="font-medium">{name}</Td>}
                      <Td className="max-w-56 truncate text-muted">{appointment.doctorName}</Td>
                      <Td className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => setDetail(appointment)}>
                          Ver
                        </Button>
                      </Td>
                    </Tr>
                  )
                })}
              </TBody>
            </Table>
          )}
        </Card>

        <aside className="space-y-5">
          <Card className="p-5">
            <p className="text-xs font-medium text-muted">
              {role === 'PATIENT' ? 'Tu resumen' : role === 'DOCTOR' ? 'Tu consulta' : 'En el consultorio'}
            </p>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink">
                  {role === 'PATIENT'
                    ? 'Citas confirmadas'
                    : role === 'DOCTOR'
                      ? 'Pacientes en tu agenda'
                      : 'Pacientes en el directorio'}
                </p>
                <p className="font-display mt-1 text-4xl font-semibold leading-none tabular-nums text-brand">
                  {role === 'PATIENT'
                    ? appointments.loading
                      ? '—'
                      : stats.confirmed
                    : role === 'DOCTOR'
                      ? appointments.loading
                        ? '—'
                        : stats.uniquePatients
                      : patients.loading
                        ? '—'
                        : (patients.data?.length ?? 0)}
                </p>
              </div>
              <Link
                to={role === 'PATIENT' ? '/citas' : '/pacientes'}
                className="mb-0.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                {role === 'PATIENT' ? 'Mis citas' : 'Ver pacientes'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <dl className="mt-5 divide-y divide-[var(--line)] border-t border-line text-sm">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">Citas registradas</dt>
                <dd className="font-semibold tabular-nums text-ink">{appointments.loading ? '—' : stats.total}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">Confirmadas</dt>
                <dd className="font-semibold tabular-nums text-ink">{appointments.loading ? '—' : stats.confirmed}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-muted">{role === 'DOCTOR' ? 'Canceladas' : 'Avisos registrados'}</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {role === 'DOCTOR'
                    ? appointments.loading
                      ? '—'
                      : stats.cancelled
                    : notifications.loading
                      ? '—'
                      : (notifications.data?.length ?? 0)}
                </dd>
              </div>
            </dl>
          </Card>

          {role === 'PATIENT' ? (
            <Card>
              <CardHeader title="Equipo médico" description="Especialistas disponibles para agendar." />
              <ul className="divide-y divide-[var(--line)]">
                {CLINIC_DOCTORS.map((doctor) => (
                  <li key={doctor.name} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand/10 text-brand">
                        <Stethoscope className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-ink">{doctor.name}</p>
                        <p className="text-[11px] text-muted">{doctor.specialty}</p>
                      </div>
                    </div>
                    <Link
                      to={`/citas/nueva?doctor=${encodeURIComponent(doctor.name)}`}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      Agendar
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Card>
              <CardHeader
                title="El pulso de la semana"
                description={role === 'DOCTOR' ? 'Tus citas confirmadas por día.' : 'Citas confirmadas por día.'}
              />
              {appointments.loading ? (
                <div className="space-y-3 px-5 py-5">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton key={index} className="h-7 w-full" />
                  ))}
                </div>
              ) : (
                <>
                  {appointmentSchedule.dailyCounts.every((day) => day.count === 0) && (
                    <p className="px-5 pt-4 text-xs leading-relaxed text-muted">
                      Semana despejada por ahora; los nuevos turnos se reflejarán aquí.
                    </p>
                  )}
                  <Table>
                    <THead>
                      <Tr>
                        <Th>Día</Th>
                        <Th className="text-right">Citas</Th>
                      </Tr>
                    </THead>
                    <TBody>
                      {appointmentSchedule.dailyCounts.map((day) => (
                        <Tr key={day.key}>
                          <Td className={day.isToday ? 'font-semibold text-brand' : 'text-muted'}>
                            {day.isToday ? 'Hoy · ' : ''}
                            {day.label}
                          </Td>
                          <Td className="text-right font-semibold tabular-nums">{day.count}</Td>
                        </Tr>
                      ))}
                    </TBody>
                  </Table>
                </>
              )}
            </Card>
          )}
        </aside>
      </div>

      {role === 'PATIENT' && (
        <Card>
          <CardHeader
            title="Tus últimos avisos"
            description="Confirmaciones de tus citas por WhatsApp."
            actions={
              <Link to="/notificaciones" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Ver todos
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {notifications.loading ? (
            <div className="space-y-3 px-5 py-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (notifications.data?.length ?? 0) === 0 ? (
            <div className="flex items-center gap-3 px-5 py-6 text-sm text-muted">
              <MessageSquareText className="h-5 w-5 text-brand" />
              <span>Aún no tienes avisos registrados.</span>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {(notifications.data ?? []).slice(0, 3).map((notification) => (
                <li key={notification.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink">{notification.message}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{formatDateTime(notification.createdAt)}</p>
                  </div>
                  <Badge
                    tone={
                      notification.status === 'SENT'
                        ? 'success'
                        : notification.status === 'FAILED'
                          ? 'danger'
                          : notification.status === 'PENDING'
                            ? 'warning'
                            : 'neutral'
                    }
                    dot={false}
                  >
                    {notification.status === 'SENT'
                      ? 'Enviado'
                      : notification.status === 'PENDING'
                        ? 'Pendiente'
                        : notification.status === 'FAILED'
                          ? 'Fallido'
                          : 'Omitido'}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {role === 'ADMIN' && (
        <Card className="mt-4">
          <CardHeader
            title="Mensajes de confirmación"
            description="Actividad de los últimos siete días."
            actions={
              <Link to="/notificaciones" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Ver bandeja
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="px-2 py-4">
            {notifications.loading ? (
              <Skeleton className="h-40 w-full" />
            ) : (notifications.data?.length ?? 0) === 0 ? (
              <div className="flex flex-col items-start gap-2 px-5 py-7 sm:flex-row sm:items-center sm:gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-elevated text-brand">
                  <MessageSquareText className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-ink">Aún no hay mensajes que contar.</p>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                    Las confirmaciones de citas aparecerán aquí cuando se registren los primeros avisos.
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={notificationData} margin={{ top: 8, right: 20, bottom: 4, left: -12 }}>
                    <CartesianGrid vertical={false} stroke={palette.grid} />
                    <XAxis dataKey="day" stroke={palette.text} tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis
                      allowDecimals={false}
                      stroke={palette.text}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      width={40}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="linear"
                      dataKey="notificaciones"
                      stroke={palette.brand}
                      strokeWidth={2.4}
                      dot={{ r: 3, fill: palette.brand, strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Card>
      )}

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
              {role === 'PATIENT' && detail.status === 'CONFIRMED' && (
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
              <Link
                to="/citas"
                className="inline-flex items-center rounded-md bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-strong [data-theme=dark]:text-[#11221e]"
              >
                Ir a agenda
              </Link>
            </>
          ) : undefined
        }
      >
        {detail && (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-muted">Paciente</dt>
              <dd className="mt-0.5 font-medium text-ink">
                {namesById.get(detail.patientId) ?? `Paciente #${detail.patientId}`}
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
            ? `Se cancelará tu cita #${cancelTarget.id} con ${cancelTarget.doctorName}. El horario quedará disponible para otra reserva.`
            : ''
        }
        confirmLabel="Sí, cancelar"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  )
}
