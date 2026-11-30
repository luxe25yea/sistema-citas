/**
 * Aritmética de fechas para la vista semanal.
 *
 * Igual que en el resto de la app, se trabaja con hora local: el backend envía
 * LocalDateTime sin zona ("2026-11-28T10:00:00"), así que nunca se usa
 * toISOString() ni se asume UTC para no correr las citas de horario.
 */

export const FIRST_HOUR = 8
export const LAST_HOUR = 19

export interface WeekDay {
  date: Date
  /** yyyy-mm-dd en hora local */
  key: string
  weekdayShort: string
  dayNumber: string
  monthShort: string
  isToday: boolean
}

const WEEKDAY_FORMAT = new Intl.DateTimeFormat('es-AR', { weekday: 'short' })
const MONTH_FORMAT = new Intl.DateTimeFormat('es-AR', { month: 'short' })

export function parseLocalDateTime(value: string): Date {
  const [datePart, timePart = '00:00:00'] = value.split('T')
  const [year, month, day] = datePart.split('-').map(Number)
  const [hours, minutes, seconds] = timePart.split(':').map(Number)
  return new Date(year, (month ?? 1) - 1, day ?? 1, hours || 0, minutes || 0, seconds || 0)
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** Lunes como primer día de la semana */
export function startOfWeek(date: Date): Date {
  const base = startOfDay(date)
  const offset = (base.getDay() + 6) % 7
  return addDays(base, -offset)
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  )
}

export function dayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function buildWeek(start: Date): WeekDay[] {
  const today = new Date()
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index)
    return {
      date,
      key: dayKey(date),
      weekdayShort: WEEKDAY_FORMAT.format(date).replace('.', ''),
      dayNumber: String(date.getDate()).padStart(2, '0'),
      monthShort: MONTH_FORMAT.format(date).replace('.', ''),
      isToday: isSameDay(date, today),
    }
  })
}

export function weekRangeLabel(start: Date): string {
  const end = addDays(start, 6)
  const sameMonth = start.getMonth() === end.getMonth()
  const startLabel = `${start.getDate()}${sameMonth ? '' : ` ${MONTH_FORMAT.format(start).replace('.', '')}`}`
  return `${startLabel} – ${end.getDate()} ${MONTH_FORMAT.format(end).replace('.', '')} ${end.getFullYear()}`
}

export function timeLabel(value: string): string {
  const date = parseLocalDateTime(value)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** Paleta estable por médico: el mismo nombre siempre recibe el mismo color */
const DOCTOR_TONES = [
  'border-emerald-200 bg-emerald-50 text-emerald-900 [data-theme=dark]:border-emerald-400/50 [data-theme=dark]:bg-emerald-400/10 [data-theme=dark]:text-emerald-200',
  'border-teal-200 bg-teal-50 text-teal-900 [data-theme=dark]:border-teal-400/50 [data-theme=dark]:bg-teal-400/10 [data-theme=dark]:text-teal-200',
  'border-violet-200 bg-violet-50 text-violet-900 [data-theme=dark]:border-violet-400/50 [data-theme=dark]:bg-violet-400/10 [data-theme=dark]:text-violet-200',
  'border-amber-200 bg-amber-50 text-amber-900 [data-theme=dark]:border-amber-400/50 [data-theme=dark]:bg-amber-400/10 [data-theme=dark]:text-amber-200',
  'border-rose-200 bg-rose-50 text-rose-900 [data-theme=dark]:border-rose-400/50 [data-theme=dark]:bg-rose-400/10 [data-theme=dark]:text-rose-200',
]

export function doctorTone(doctorName: string): string {
  let hash = 0
  for (let index = 0; index < doctorName.length; index += 1) {
    hash = (hash * 31 + doctorName.charCodeAt(index)) % 9973
  }
  return DOCTOR_TONES[hash % DOCTOR_TONES.length]
}
