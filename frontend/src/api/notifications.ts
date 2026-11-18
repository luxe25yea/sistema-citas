import type { Notification } from '../types'
import { request } from './http'

/** notification-service :8083 */
const BASE = '/api/notifications'

export interface NotificationFilters {
  patientId?: number
  appointmentId?: number
}

export function listNotifications(filters: NotificationFilters = {}): Promise<Notification[]> {
  const params = new URLSearchParams()
  if (filters.patientId) params.set('patientId', String(filters.patientId))
  if (filters.appointmentId) params.set('appointmentId', String(filters.appointmentId))
  const query = params.toString()
  return request<Notification[]>(query ? `${BASE}?${query}` : BASE)
}

export function getNotification(id: number): Promise<Notification> {
  return request<Notification>(`${BASE}/${id}`)
}
