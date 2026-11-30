/**
 * Helpers de formato.
 *
 * Importante: el backend usa LocalDateTime (sin zona horaria). Por eso las
 * fechas se envían y se muestran como hora local "tal cual", sin convertir a
 * UTC con toISOString(), que restaría horas según el huso del navegador.
 */

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const LONG_DATE_FORMAT = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function fullName(person: { firstName: string; lastName: string }): string {
  return `${person.firstName} ${person.lastName}`
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return DATE_TIME_FORMAT.format(date)
}

export function formatLongDate(date: Date = new Date()): string {
  const parts = LONG_DATE_FORMAT.formatToParts(date)
  const weekday = parts.find((part) => part.type === 'weekday')?.value ?? ''
  const day = parts.find((part) => part.type === 'day')?.value ?? ''
  const month = parts.find((part) => part.type === 'month')?.value ?? ''
  return `${weekday} ${day} de ${month}`.toLocaleLowerCase('es-MX')
}

export function greeting(date: Date = new Date()): string {
  const hour = date.getHours()
  if (hour < 12) return 'Buenos días'
  if (hour < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

/** Valor para el atributo min de un <input type="datetime-local">: ahora mismo */
export function nowInputValue(): string {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`
}

/** Valor inicial sugerido del formulario: mañana a las 10:00 */
export function tomorrowAtTenInputValue(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T10:00`
}

/** "2026-11-28T10:00" -> "2026-11-28T10:00:00" (formato que acepta LocalDateTime) */
export function normalizeDateTimeInput(value: string): string {
  if (!value) return value
  return value.length === 16 ? `${value}:00` : value
}
