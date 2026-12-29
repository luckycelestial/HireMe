import { api } from '../lib/api';

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type?: string;
  isRead: boolean;
  createdAt: string;
}

export const notificationService = {
  getAll: async () => {
    const res = await api.get('/notifications');
    return (res.data.data?.notifications || res.data.data || []) as NotificationItem[];
  },

  getUnreadCount: async () => {
    const res = await api.get('/notifications/unread-count');
    return Number(res.data.data?.unreadCount ?? res.data.data?.count ?? 0);
  },

  markAsRead: async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
  },

  markAllAsRead: async () => {
    await api.patch('/notifications/read-all');
  },
};
