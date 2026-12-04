import { getDemoNotifications, withDemoFallback } from '../lib/demoData'
import type { Notification } from '../types'
import { request } from './http'

/** notification-service :8083 */
const BASE = '/api/notifications'

export interface NotificationFilters {
  patientId?: number
  appointmentId?: number
}

export function listNotifications(filters: NotificationFilters = {}, signal?: AbortSignal): Promise<Notification[]> {
  const params = new URLSearchParams()
  if (filters.patientId) params.set('patientId', String(filters.patientId))
  if (filters.appointmentId) params.set('appointmentId', String(filters.appointmentId))
  const query = params.toString()
  return withDemoFallback(
    () => request<Notification[]>(query ? `${BASE}?${query}` : BASE, { signal }),
    () => getDemoNotifications(filters),
    signal,
  )
}
