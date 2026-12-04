import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo } from 'react'
import type { Appointment } from '../types'
import { buildWeek, doctorTone, parseLocalDateTime, timeLabel, weekRangeLabel } from '../lib/calendar'

interface WeekCalendarProps {
  appointments: Appointment[]
  patientNames: Map<number, string>
  weekStart: Date
  onPrevWeek: () => void
  onNextWeek: () => void
  onToday: () => void
  onSelect: (appointment: Appointment) => void
}

export function WeekCalendar({
  appointments,
  patientNames,
  weekStart,
  onPrevWeek,
  onNextWeek,
  onToday,
  onSelect,
}: WeekCalendarProps) {
  const days = useMemo(() => buildWeek(weekStart), [weekStart])

  const byDay = useMemo(() => {
    const map = new Map<string, Appointment[]>()
    for (const appointment of appointments) {
      const date = parseLocalDateTime(appointment.dateTime)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      const list = map.get(key) ?? []
      list.push(appointment)
      map.set(key, list)
    }
    for (const list of map.values()) list.sort((a, b) => a.dateTime.localeCompare(b.dateTime))
    return map
  }, [appointments])

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrevWeek}
            aria-label="Semana anterior"
            className="rounded-md border border-line bg-surface p-1.5 text-muted transition-colors hover:border-brand/30 hover:text-brand"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNextWeek}
            aria-label="Semana siguiente"
            className="rounded-md border border-line bg-surface p-1.5 text-muted transition-colors hover:border-brand/30 hover:text-brand"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-2 font-display text-sm font-semibold capitalize text-ink">
            {weekRangeLabel(weekStart)}
          </span>
        </div>
        <button
          type="button"
          onClick={onToday}
          className="rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:border-brand/30 hover:text-brand"
        >
          Hoy
        </button>
      </div>

      <div
        role="region"
        aria-label="Agenda semanal; desplaza horizontalmente para ver los siete días"
        tabIndex={0}
        className="overflow-x-auto px-4 py-4 focus-visible:outline-offset-[-2px]"
      >
        <div className="grid min-w-[820px] grid-cols-7 gap-2">
          {days.map((day) => {
            const items = byDay.get(day.key) ?? []
            return (
              <div key={day.key} className="flex flex-col rounded-md border border-line bg-surface">
                <div
                  className={`rounded-t-md border-b border-line px-2 py-2 text-center ${
                    day.isToday ? 'bg-brand/10' : 'bg-elevated/50'
                  }`}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {day.weekdayShort}
                  </p>
                  <p
                    className={`font-display text-lg font-bold leading-tight tabular-nums ${
                      day.isToday ? 'text-brand' : 'text-ink'
                    }`}
                  >
                    {day.dayNumber}
                  </p>
                </div>

                <div className="flex min-h-[180px] flex-1 flex-col gap-1.5 p-1.5">
                  {items.length === 0 ? (
                    <p className="px-1 py-2 text-[10px] text-muted/40">libre</p>
                  ) : (
                    items.map((appointment) => {
                      const cancelled = appointment.status === 'CANCELLED'
                      const patient = patientNames.get(appointment.patientId) ?? `Paciente #${appointment.patientId}`
                      return (
                        <button
                          key={appointment.id}
                          type="button"
                          onClick={() => onSelect(appointment)}
                          className={`w-full rounded-md border border-l-2 px-2 py-1.5 text-left text-[11px] leading-snug transition-opacity hover:opacity-80 ${
                            cancelled
                              ? 'border-line bg-elevated/40 text-muted line-through opacity-60'
                              : doctorTone(appointment.doctorName)
                          }`}
                        >
                          <span className="block font-mono text-[10px] tabular-nums opacity-90">
                            {timeLabel(appointment.dateTime)}
                          </span>
                          <span className="block truncate font-semibold">{patient}</span>
                          <span className="block truncate opacity-70">{appointment.doctorName}</span>
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-line px-5 py-3 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brand" /> Confirmada (color por médico)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-muted/50" /> Cancelada
        </span>
        <span className="ml-auto">Haz clic en una cita para ver el detalle</span>
      </div>
    </div>
  )
}
