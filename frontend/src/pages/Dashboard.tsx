import { ArrowUpRight, CalendarDays, MessageSquareText, Plus, UserPlus } from 'lucide-react'
import { useMemo } from 'react'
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
import { listAppointments } from '../api/appointments'
import { listNotifications } from '../api/notifications'
import { listPatients } from '../api/patients'
import { Card, CardHeader } from '../components/Card'
import { InlineAlert, Skeleton } from '../components/Feedback'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { addDays, dayKey, parseLocalDateTime, startOfDay } from '../lib/calendar'
import { formatDateTime, formatLongDate, fullName } from '../lib/format'
import { useTheme } from '../lib/theme'

const DAY_FORMAT = new Intl.DateTimeFormat('es-MX', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
})

export function Dashboard() {
  const { theme } = useTheme()
  const palette = theme === 'dark'
    ? {
        brand: '#6dc4b4',
        grid: 'rgba(237, 240, 231, 0.12)',
        text: '#a9b5aa',
        tooltipBg: '#202f29',
        tooltipBorder: '#3b4a42',
      }
    : {
        brand: '#205e56',
        grid: 'rgba(38, 59, 55, 0.1)',
        text: '#687872',
        tooltipBg: '#fffdf8',
        tooltipBorder: '#ded8ca',
      }

  const patients = useAsync(() => listPatients(), [])
  const appointments = useAsync(() => listAppointments(), [])
  const notifications = useAsync(() => listNotifications(), [])

  const namesById = useMemo(() => {
    const map = new Map<number, string>()
    for (const patient of patients.data ?? []) map.set(patient.id, fullName(patient))
    return map
  }, [patients.data])

  const stats = useMemo(() => {
    const list = appointments.data ?? []
    const confirmed = list.filter((item) => item.status === 'CONFIRMED').length
    return {
      total: list.length,
      confirmed,
    }
  }, [appointments.data])

  const appointmentSchedule = useMemo(() => {
    const today = startOfDay(new Date())
    const todayKey = dayKey(today)
    const days = Array.from({ length: 7 }, (_, index) => addDays(today, index))
    const counts = new Map(days.map((date) => [dayKey(date), 0]))
    const upcoming: NonNullable<typeof appointments.data> = []

    for (const appointment of appointments.data ?? []) {
      if (appointment.status !== 'CONFIRMED') continue

      const date = parseLocalDateTime(appointment.dateTime)
      if (Number.isNaN(date.getTime())) continue

      const key = dayKey(date)
      if (key >= todayKey) upcoming.push(appointment)
      if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1)
    }

    upcoming.sort((a, b) => a.dateTime.localeCompare(b.dateTime))

    return {
      upcoming: upcoming.slice(0, 5),
      dailyCounts: days.map((date) => ({
        key: dayKey(date),
        label: DAY_FORMAT.format(date),
        isToday: dayKey(date) === todayKey,
        count: counts.get(dayKey(date)) ?? 0,
      })),
    }
  }, [appointments.data])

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

  const errors = [patients.error, appointments.error, notifications.error].filter(Boolean) as string[]
  const appointmentsToday = appointmentSchedule.dailyCounts.find((day) => day.isToday)?.count ?? 0

  const tooltipStyle = {
    background: palette.tooltipBg,
    border: `1px solid ${palette.tooltipBorder}`,
    borderRadius: 6,
    fontSize: 12,
    color: palette.text,
    boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
  }

  return (
    <div className="dashboard min-h-[calc(100vh-10rem)] space-y-5 rounded-2xl bg-canvas p-4 sm:p-6">
      <section className="dashboard-hero grid gap-6 rounded-2xl px-5 py-6 sm:px-7 sm:py-7 lg:grid-cols-[minmax(0,1fr)_13rem] lg:items-end">
        <div>
          <p className="text-sm font-medium text-[#c7ddd3]">{formatLongDate()}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#fffdf8] sm:text-4xl">
            Agenda de hoy
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#e2e8dc]">
            {appointments.loading
              ? 'Cargando las citas confirmadas.'
              : appointments.error
                ? 'No pudimos consultar la agenda.'
                : appointmentsToday > 0
                  ? `Hay ${appointmentsToday} ${appointmentsToday === 1 ? 'cita confirmada' : 'citas confirmadas'} para hoy. Aquí también verás lo que sigue.`
                  : 'Hoy no hay citas confirmadas. Las próximas atenciones aparecerán aquí.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              to="/citas/nueva"
              className="inline-flex items-center gap-2 rounded-md bg-[#f2eee4] px-4 py-2.5 text-[13px] font-semibold text-[#205e56] transition-colors hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              Agendar cita
            </Link>
            <Link
              to="/pacientes/nuevo"
              className="inline-flex items-center gap-2 rounded-md border border-white/25 px-4 py-2.5 text-[13px] font-medium text-[#fffdf8] transition-colors hover:bg-white/10"
            >
              <UserPlus className="h-4 w-4" />
              Registrar paciente
            </Link>
          </div>
        </div>
        <div className="dashboard-hero-date flex flex-col items-start gap-1 border-t pt-4 lg:block lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <p className="text-xs font-medium text-[#c7ddd3]">Atenciones de hoy</p>
          <p className="text-5xl font-semibold leading-none tabular-nums text-[#fffdf8] sm:text-6xl">
            {appointments.loading || appointments.error ? '—' : appointmentsToday}
          </p>
          <p className="text-xs text-[#e2e8dc]">{appointmentsToday === 1 ? 'cita confirmada' : 'citas confirmadas'}</p>
        </div>
      </section>

      {errors.length > 0 && (
        <div className="mb-5 space-y-2">
          {errors.map((message) => (
            <InlineAlert key={message} tone="error" title="No se pudieron cargar todos los datos">
              {message}
            </InlineAlert>
          ))}
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(18rem,0.82fr)]">
        <Card>
          <CardHeader
            title="Lo que sigue en consulta"
            description="Las próximas citas confirmadas, por horario."
            actions={
              <Link to="/citas" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                Abrir agenda
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {appointments.loading ? (
            <div className="space-y-3 px-5 py-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-full" />
              ))}
            </div>
          ) : appointmentSchedule.upcoming.length === 0 ? (
            <div className="px-6 py-9 sm:px-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-elevated text-brand">
                <CalendarDays className="h-5 w-5" strokeWidth={1.7} />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-ink">La agenda está en calma.</h2>
              <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                No hay próximas citas confirmadas. Cuando reserves la siguiente, la verás aquí.
              </p>
              <Link
                to="/citas/nueva"
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-strong"
              >
                <Plus className="h-3.5 w-3.5" />
                Agendar la siguiente
              </Link>
            </div>
          ) : (
            <Table>
              <THead>
                <Tr>
                  <Th>Fecha y hora</Th>
                  <Th>Paciente</Th>
                  <Th>Médico</Th>
                </Tr>
              </THead>
              <TBody>
                {appointmentSchedule.upcoming.map((appointment) => {
                  const name = namesById.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`
                  return (
                    <Tr key={appointment.id}>
                      <Td className="whitespace-nowrap text-xs font-medium tabular-nums text-muted">
                        {formatDateTime(appointment.dateTime)}
                      </Td>
                      <Td className="font-medium">{name}</Td>
                      <Td className="text-muted">{appointment.doctorName}</Td>
                    </Tr>
                  )
                })}
              </TBody>
            </Table>
          )}
        </Card>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-muted">En el consultorio</p>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink">Pacientes en el directorio</p>
                <p className="mt-1 text-4xl font-semibold leading-none tabular-nums text-brand">
                  {patients.loading ? '—' : (patients.data?.length ?? 0)}
                </p>
              </div>
              <Link
                to="/pacientes"
                className="mb-0.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                Ver pacientes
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
                <dt className="text-muted">Avisos registrados</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {notifications.loading ? '—' : (notifications.data?.length ?? 0)}
                </dd>
              </div>
            </dl>
          </section>

          <Card>
            <CardHeader title="El pulso de la semana" description="Citas confirmadas por día." />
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
        </aside>
      </div>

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
    </div>
  )
}
