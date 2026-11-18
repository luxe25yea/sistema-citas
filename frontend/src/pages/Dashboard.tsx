import { ArrowUpRight, BellRing, CalendarCheck, CalendarDays, TriangleAlert, Users } from 'lucide-react'
import { motion } from 'motion/react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { listAppointments } from '../api/appointments'
import { listNotifications } from '../api/notifications'
import { listPatients } from '../api/patients'
import { Avatar } from '../components/Avatar'
import { Badge } from '../components/Badge'
import { buttonClass } from '../components/Button'
import { Card, CardHeader } from '../components/Card'
import { EmptyState, InlineAlert, Skeleton } from '../components/Feedback'
import { PageHeader } from '../components/PageHeader'
import { StatCard } from '../components/StatCard'
import { Table, TBody, Td, Th, THead, Tr } from '../components/Table'
import { useAsync } from '../hooks/useAsync'
import { addDays, dayKey, startOfDay } from '../lib/calendar'
import { chartPalette } from '../lib/chartTheme'
import { formatDateTime, fullName, greeting } from '../lib/format'
import { useTheme } from '../lib/theme'

export function Dashboard() {
  const { theme } = useTheme()
  const palette = chartPalette(theme)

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
      cancelled: list.length - confirmed,
    }
  }, [appointments.data])

  const statusData = useMemo(
    () => [
      { name: 'Confirmadas', value: stats.confirmed },
      { name: 'Canceladas', value: stats.cancelled },
    ],
    [stats],
  )

  const doctorData = useMemo(() => {
    const counts = new Map<string, number>()
    for (const appointment of appointments.data ?? []) {
      if (appointment.status !== 'CONFIRMED') continue
      counts.set(appointment.doctorName, (counts.get(appointment.doctorName) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, citas]) => ({ name, citas }))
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

  const latest = useMemo(
    () => [...(appointments.data ?? [])].sort((a, b) => b.dateTime.localeCompare(a.dateTime)).slice(0, 5),
    [appointments.data],
  )

  const errors = [patients.error, appointments.error, notifications.error].filter(Boolean) as string[]

  const tooltipStyle = {
    background: palette.tooltipBg,
    border: `1px solid ${palette.tooltipBorder}`,
    borderRadius: 12,
    fontSize: 12,
    color: palette.text,
    boxShadow: '0 20px 60px -30px rgba(0,0,0,0.6)',
  }

  return (
    <>
      <PageHeader
        eyebrow="Panel"
        title="Panel de control"
        description="Estado general del sistema distribuido de reservas y notificación de citas."
      />

      {errors.length > 0 && (
        <div className="mb-5 space-y-2">
          {errors.map((message) => (
            <InlineAlert key={message} tone="error" title="No se pudieron cargar todos los datos">
              {message}
            </InlineAlert>
          ))}
        </div>
      )}

      {/* Hero */}
      <section className="relative mb-6 overflow-hidden rounded-2xl border border-line bg-surface/70 p-6 sm:p-8">
        <div aria-hidden="true" className="absolute inset-0 grid-pattern opacity-60" />
        <div aria-hidden="true" className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-brand/15 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative max-w-2xl">
          <Badge tone="brand">Sistema operativo</Badge>
          <h2 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-[32px]">
            <span className="text-gradient">{greeting()}</span>
            , esta es tu agenda de hoy
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {stats.confirmed} citas confirmadas · {patients.data?.length ?? 0} pacientes registrados ·{' '}
            {notifications.data?.length ?? 0} notificaciones enviadas.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/citas/nueva" className={buttonClass('primary')}>
              <CalendarDays className="h-4 w-4" strokeWidth={2} />
              Reservar cita
            </Link>
            <Link to="/pacientes/nuevo" className={buttonClass('secondary')}>
              <Users className="h-4 w-4" strokeWidth={1.9} />
              Nuevo paciente
            </Link>
          </div>
        </div>
      </section>

      {/* Métricas */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pacientes"
          value={patients.loading ? '—' : (patients.data?.length ?? 0)}
          hint="patient-service · 8081"
          icon={Users}
          accent="brand"
        />
        <StatCard
          label="Citas totales"
          value={appointments.loading ? '—' : stats.total}
          hint="appointment-service · 8082"
          icon={CalendarDays}
          accent="sky"
        />
        <StatCard
          label="Confirmadas"
          value={appointments.loading ? '—' : stats.confirmed}
          hint="Ocupan turno de agenda"
          icon={CalendarCheck}
          accent="violet"
        />
        <StatCard
          label="Notificaciones"
          value={notifications.loading ? '—' : (notifications.data?.length ?? 0)}
          hint="notification-service · 8083"
          icon={BellRing}
          accent="amber"
        />
      </div>

      {/* Gráficos */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Estado de las citas" description="Confirmadas vs. canceladas" />
          <div className="px-4 py-4">
            {appointments.loading ? (
              <Skeleton className="h-44 w-full" />
            ) : stats.total === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="Sin datos todavía"
                description="Reserva la primera cita para ver la distribución."
              />
            ) : (
              <div className="flex items-center gap-2">
                <div className="h-44 w-1/2 min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={46}
                        outerRadius={68}
                        paddingAngle={4}
                        stroke="none"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={entry.name} fill={palette.slices[index % palette.slices.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="flex-1 space-y-2 text-xs">
                  {statusData.map((entry, index) => (
                    <li key={entry.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-muted">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: palette.slices[index % palette.slices.length] }}
                        />
                        {entry.name}
                      </span>
                      <span className="font-display font-semibold tabular-nums text-ink">{entry.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Citas por médico" description="Solo citas confirmadas" />
          <div className="px-2 py-4">
            {appointments.loading ? (
              <Skeleton className="h-44 w-full" />
            ) : doctorData.length === 0 ? (
              <EmptyState
                icon={TriangleAlert}
                title="Aún no hay médicos con citas"
                description="Cuando confirmes una cita aparecerá aquí el conteo por profesional."
              />
            ) : (
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={doctorData} layout="vertical" margin={{ top: 4, right: 20, bottom: 4, left: 8 }}>
                    <CartesianGrid horizontal={false} stroke={palette.grid} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      stroke={palette.text}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      stroke={palette.text}
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: palette.grid }} />
                    <Bar dataKey="citas" fill={palette.brand} radius={[0, 6, 6, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Notificaciones de los últimos 7 días"
          description="Despachadas por notification-service al confirmar citas"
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
                    type="monotone"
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

      {/* Últimas citas */}
      <Card className="mt-4">
        <CardHeader
          title="Últimas citas"
          description="Las 5 más recientes"
          actions={
            <Link to="/citas" className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
              Ver agenda
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        />

        {appointments.loading ? (
          <div className="space-y-3 px-5 py-5">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : latest.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="Todavía no hay citas"
            description="Reserva la primera cita y aquí verás el resumen de la agenda."
            action={
              <Link to="/citas/nueva" className={buttonClass('primary', 'sm', 'mt-1')}>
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
              {latest.map((appointment, index) => {
                const name = namesById.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`
                return (
                  <motion.tr
                    key={appointment.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04, duration: 0.22 }}
                    className="group transition-colors hover:bg-elevated/40"
                  >
                    <Td>
                      <span className="flex items-center gap-2.5">
                        <Avatar name={name} size="sm" />
                        <span className="font-medium text-ink">{name}</span>
                      </span>
                    </Td>
                    <Td className="text-muted">{appointment.doctorName}</Td>
                    <Td className="whitespace-nowrap font-mono text-xs tabular-nums text-muted">
                      {formatDateTime(appointment.dateTime)}
                    </Td>
                    <Td>
                      <Badge tone={appointment.status === 'CONFIRMED' ? 'success' : 'neutral'}>
                        {appointment.status === 'CONFIRMED' ? 'Confirmada' : 'Cancelada'}
                      </Badge>
                    </Td>
                  </motion.tr>
                )
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </>
  )
}
