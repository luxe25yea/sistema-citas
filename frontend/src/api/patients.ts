import { createDemoPatient, getDemoPatients, withDemoFallback } from '../lib/demoData'
import type { CreatePatientInput, Patient } from '../types'
import { request } from './http'

/** patient-service :8081 */
const BASE = '/api/patients'

export function listPatients(signal?: AbortSignal): Promise<Patient[]> {
  return withDemoFallback(() => request<Patient[]>(BASE, { signal }), () => getDemoPatients(), signal)
}

export function createPatient(input: CreatePatientInput): Promise<Patient> {
  return withDemoFallback(
    () => request<Patient>(BASE, { method: 'POST', body: input }),
    () => createDemoPatient(input),
  )
}
