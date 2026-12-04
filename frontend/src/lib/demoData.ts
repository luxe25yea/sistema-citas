import { useEffect, useState } from 'react'
import { ApiError } from '../api/http'
import type {
  Appointment,
  CreateAppointmentInput,
  CreatePatientInput,
  DoctorProfile,
  Notification,
  Patient,
} from '../types'
import { addDays, dayKey } from './calendar'

let demoFallbackActive = false
const demoListeners = new Set<(active: boolean) => void>()

function setDemoFallbackActive(active: boolean) {
  if (demoFallbackActive === active) return
  demoFallbackActive = active
  demoListeners.forEach((listener) => listener(active))
}

export function useDemoFallbackStatus(): boolean {
  const [active, setActive] = useState(demoFallbackActive)
  useEffect(() => {
    demoListeners.add(setActive)
    setActive(demoFallbackActive)
    return () => {
      demoListeners.delete(setActive)
    }
  }, [])
  return active
}

export async function withDemoFallback<T>(
  remote: () => Promise<T>,
  local: () => T,
  signal?: AbortSignal,
): Promise<T> {
  try {
    const result = await remote()
    setDemoFallbackActive(false)
    return result
  } catch (error) {
    if (signal?.aborted) throw error
    if (error instanceof ApiError && (error.status === 0 || error.status >= 500)) {
      setDemoFallbackActive(true)
      return local()
    }
    throw error
  }
}

/** Catálogo clínico de médicos para autocompletado y tarjetas de selección */
export const CLINIC_DOCTORS: DoctorProfile[] = [
  { name: 'Dr. Roberto Gomez', specialty: 'Medicina General' },
  { name: 'Dra. Maria Lopez', specialty: 'Medicina Familiar' },
  { name: 'Dra. Sofía Morales', specialty: 'Cardiología' },
  { name: 'Dr. Diego Herrera', specialty: 'Pediatría' },
]

function isoAtOffset(dayOffset: number, time: string): string {
  const date = addDays(new Date(), dayOffset)
  return `${dayKey(date)}T${time}:00`
}

function buildSeedPatients(): Patient[] {
  return [
    { id: 1, firstName: 'Ana', lastName: 'Gómez', email: 'ana.gomez@ejemplo.com', phone: '+52 55 4120 1101' },
    { id: 2, firstName: 'Carlos', lastName: 'Paredes', email: 'carlos.paredes@ejemplo.com', phone: '+52 55 4120 2202' },
    { id: 3, firstName: 'Lucía', lastName: 'Fernández', email: 'lucia.fernandez@ejemplo.com', phone: '+52 55 4120 3303' },
    { id: 4, firstName: 'Mateo', lastName: 'Silva', email: 'mateo.silva@ejemplo.com', phone: '+52 55 4120 4404' },
  ]
}

function buildSeedAppointments(): Appointment[] {
  return [
    {
      id: 101,
      patientId: 1,
      doctorName: 'Dr. Roberto Gomez',
      dateTime: isoAtOffset(0, '16:30'),
      reason: 'Control anual y revisión de resultados de laboratorio',
      status: 'CONFIRMED',
    },
    {
      id: 102,
      patientId: 2,
      doctorName: 'Dr. Roberto Gomez',
      dateTime: isoAtOffset(0, '18:00'),
      reason: 'Dolor lumbar persistente desde hace una semana',
      status: 'CONFIRMED',
    },
    {
      id: 103,
      patientId: 3,
      doctorName: 'Dra. Maria Lopez',
      dateTime: isoAtOffset(1, '10:00'),
      reason: 'Seguimiento de presión arterial',
      status: 'CONFIRMED',
    },
    {
      id: 104,
      patientId: 1,
      doctorName: 'Dra. Sofía Morales',
      dateTime: isoAtOffset(2, '11:30'),
      reason: 'Valoración preventiva',
      status: 'CONFIRMED',
    },
    {
      id: 105,
      patientId: 3,
      doctorName: 'Dr. Roberto Gomez',
      dateTime: isoAtOffset(3, '09:30'),
      reason: 'Certificado médico deportivo',
      status: 'CANCELLED',
    },
    {
      id: 106,
      patientId: 2,
      doctorName: 'Dr. Diego Herrera',
      dateTime: isoAtOffset(4, '12:00'),
      reason: 'Consulta pediátrica de seguimiento',
      status: 'CONFIRMED',
    },
  ]
}

function buildSeedNotifications(): Notification[] {
  return [
    {
      id: 201,
      appointmentId: 101,
      patientId: 1,
      recipientEmail: 'ana.gomez@ejemplo.com',
      recipientPhone: '+52 55 4120 1101',
      message: 'Hola Ana, tu cita #101 con Dr. Roberto Gómez quedó confirmada para hoy a las 16:30.',
      createdAt: isoAtOffset(-1, '14:15'),
      status: 'SENT',
      channel: 'WHATSAPP',
      providerMessageId: 'wamid.demo.101',
      deliveryError: null,
    },
    {
      id: 202,
      appointmentId: 103,
      patientId: 3,
      recipientEmail: 'lucia.fernandez@ejemplo.com',
      recipientPhone: '+52 55 4120 3303',
      message: 'Confirmación pendiente de cita #103 con Dra. Sofía Morales.',
      createdAt: isoAtOffset(0, '09:10'),
      status: 'PENDING',
      channel: 'WHATSAPP',
      providerMessageId: null,
      deliveryError: null,
    },
    {
      id: 203,
      appointmentId: 104,
      patientId: 1,
      recipientEmail: 'ana.gomez@ejemplo.com',
      recipientPhone: '+52 55 4120 1101',
      message: 'Aviso omitido para la cita #104 con Dra. Valeria Ruiz.',
      createdAt: isoAtOffset(0, '10:45'),
      status: 'SKIPPED',
      channel: 'WHATSAPP',
      providerMessageId: null,
      deliveryError: null,
    },
  ]
}

const DEMO_STORE_KEY = 'sistema-citas:demo-data:v1'

interface DemoStore {
  patients: Patient[]
  appointments: Appointment[]
  notifications: Notification[]
}

function readDemoStore(): DemoStore {
  const fallback: DemoStore = {
    patients: buildSeedPatients(),
    appointments: buildSeedAppointments(),
    notifications: buildSeedNotifications(),
  }
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(DEMO_STORE_KEY)
    if (!raw) {
      window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(fallback))
      return fallback
    }
    const parsed = JSON.parse(raw) as Partial<DemoStore>
    if (!Array.isArray(parsed.patients) || !Array.isArray(parsed.appointments) || !Array.isArray(parsed.notifications)) {
      return fallback
    }
    return parsed as DemoStore
  } catch {
    return fallback
  }
}

function writeDemoStore(store: DemoStore) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store))
}

export function getDemoPatients(): Patient[] {
  return readDemoStore().patients
}

export function createDemoPatient(input: CreatePatientInput): Patient {
  const store = readDemoStore()
  const maxId = store.patients.reduce((max, item) => Math.max(max, item.id), 0)
  const created: Patient = { id: maxId + 1, ...input }
  store.patients.push(created)
  writeDemoStore(store)
  return created
}

export function getDemoAppointments(patientId?: number): Appointment[] {
  const list = readDemoStore().appointments
  return patientId ? list.filter((item) => item.patientId === patientId) : list
}

export function createDemoAppointment(input: CreateAppointmentInput): Appointment {
  const store = readDemoStore()
  const maxId = store.appointments.reduce((max, item) => Math.max(max, item.id), 100)
  const created: Appointment = {
    id: maxId + 1,
    patientId: input.patientId,
    doctorName: input.doctorName,
    dateTime: input.dateTime,
    reason: input.reason,
    status: 'CONFIRMED',
  }
  store.appointments.push(created)

  const patient = store.patients.find((p) => p.id === input.patientId)
  const maxNotif = store.notifications.reduce((max, item) => Math.max(max, item.id), 200)
  store.notifications.unshift({
    id: maxNotif + 1,
    appointmentId: created.id,
    patientId: input.patientId,
    recipientEmail: patient?.email ?? null,
    recipientPhone: patient?.phone ?? '+52 55 0000 0000',
    message: `Cita #${created.id} confirmada con ${created.doctorName}.`,
    createdAt: new Date().toISOString(),
    status: input.whatsappOptIn ? 'SENT' : 'SKIPPED',
    channel: 'WHATSAPP',
    providerMessageId: input.whatsappOptIn ? `wamid.demo.${created.id}` : null,
    deliveryError: null,
  })

  writeDemoStore(store)
  return created
}

export function cancelDemoAppointment(id: number): void {
  const store = readDemoStore()
  store.appointments = store.appointments.map((item) =>
    item.id === id ? { ...item, status: 'CANCELLED' } : item,
  )
  writeDemoStore(store)
}

export function getDemoNotifications(filters: { patientId?: number; appointmentId?: number }): Notification[] {
  return readDemoStore().notifications.filter((item) => {
    if (filters.patientId && item.patientId !== filters.patientId) return false
    if (filters.appointmentId && item.appointmentId !== filters.appointmentId) return false
    return true
  })
}
