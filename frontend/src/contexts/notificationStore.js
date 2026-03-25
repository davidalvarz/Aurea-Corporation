import { create } from 'zustand';
import api from '@/api/axios';

export const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount:   0,

  fetchUnreadCount: async () => {
    try {
      const { data } = await api.get('/notifications/unread');
      set({ unreadCount: data.data.count });
    } catch { /* ignore */ }
  },

  addNotification: (notif) => {
    set((state) => ({
      notifications: [notif, ...state.notifications],
      unreadCount:   state.unreadCount + 1,
    }));
  },

  markAllRead: async () => {
    try {
      await api.patch('/notifications/read-all');
      set((state) => ({
        notifications: state.notifications.map(n => ({ ...n, is_read: true })),
        unreadCount:   0,
      }));
    } catch { /* ignore */ }
  },
}));
