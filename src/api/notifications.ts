import { apiClient } from './client';
import type { InAppNotificationList } from '../types/notifications';

export async function fetchNotifications(limit = 50): Promise<InAppNotificationList> {
  const { data } = await apiClient.get<InAppNotificationList>('/notifications', {
    params: { limit },
  });
  return data;
}

export async function fetchUnreadCount(): Promise<number> {
  const { data } = await apiClient.get<{ count: number }>('/notifications/unread-count');
  return data.count;
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiClient.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.post('/notifications/read-all');
}
