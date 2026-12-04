import {
  cancelDemoAppointment,
  createDemoAppointment,
  getDemoAppointments,
  withDemoFallback,
} from '../lib/demoData'
import type { Appointment, CreateAppointmentInput } from '../types'
import { request } from './http'

/** appointment-service :8082 */
const BASE = '/api/appointments'

export function listAppointments(patientId?: number, signal?: AbortSignal): Promise<Appointment[]> {
  const query = patientId ? `?patientId=${patientId}` : ''
  return withDemoFallback(
    () => request<Appointment[]>(`${BASE}${query}`, { signal }),
    () => getDemoAppointments(patientId),
    signal,
  )
}

export function createAppointment(input: CreateAppointmentInput): Promise<Appointment> {
  return withDemoFallback(
    () => request<Appointment>(BASE, { method: 'POST', body: input }),
    () => createDemoAppointment(input),
  )
}

/** Marca la cita como CANCELLED y libera el turno del médico y del paciente. */
export function cancelAppointment(id: number): Promise<void> {
  return withDemoFallback(
    () => request<void>(`${BASE}/${id}`, { method: 'DELETE' }),
    () => cancelDemoAppointment(id),
  )
}
