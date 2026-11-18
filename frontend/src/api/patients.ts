import type { CreatePatientInput, Patient } from '../types'
import { request } from './http'

/** patient-service :8081 */
const BASE = '/api/patients'

export function listPatients(): Promise<Patient[]> {
  return request<Patient[]>(BASE)
}

export function getPatient(id: number): Promise<Patient> {
  return request<Patient>(`${BASE}/${id}`)
}

export function createPatient(input: CreatePatientInput): Promise<Patient> {
  return request<Patient>(BASE, { method: 'POST', body: input })
}
