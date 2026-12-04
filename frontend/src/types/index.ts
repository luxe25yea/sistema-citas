/**
 * Tipos que reflejan exactamente los contratos JSON expuestos por los
 * microservicios Spring Boot del proyecto.
 */

export interface Patient {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
}

export type AppointmentStatus = 'CONFIRMED' | 'CANCELLED'

export interface Appointment {
  id: number
  patientId: number
  doctorName: string
  /** LocalDateTime sin zona horaria, formato ISO: 2026-11-28T10:00:00 */
  dateTime: string
  reason: string
  status: AppointmentStatus
}

export interface Notification {
  id: number
  appointmentId: number
  patientId: number
  recipientEmail: string | null
  recipientPhone: string
  message: string
  createdAt: string
  status: 'SENT' | 'PENDING' | 'FAILED' | 'SKIPPED'
  channel: 'WHATSAPP'
  providerMessageId: string | null
  deliveryError: string | null
}

export interface CreatePatientInput {
  firstName: string
  lastName: string
  email: string
  phone: string
}

export interface CreateAppointmentInput {
  patientId: number
  doctorName: string
  /** Se envía como 2026-11-28T10:00:00 (sin sufijo Z para no desfasar la hora) */
  dateTime: string
  reason: string
  whatsappOptIn: boolean
}

/** Cuerpo de error que devuelven los @RestControllerAdvice y el handler por defecto de Spring */
export interface ApiErrorBody {
  timestamp?: string
  status?: number
  error?: string
  message?: string
  path?: string
  /** Solo presente en errores 400 de Bean Validation */
  errors?: Record<string, string>
}

export type UserRole = 'PATIENT' | 'DOCTOR' | 'ADMIN'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  /** ID del paciente en patient-service cuando role === 'PATIENT' */
  patientId?: number
  /** Nombre exacto del médico en appointment-service cuando role === 'DOCTOR' */
  doctorName?: string
  specialty?: string
}

export interface DoctorProfile {
  name: string
  specialty: string
}
