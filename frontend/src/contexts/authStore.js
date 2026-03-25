import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '@/api/axios';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:            null,
      accessToken:     null,
      refreshToken:    null,
      isAuthenticated: false,
      isLoading:       false,

      setTokens: (accessToken, refreshToken) => {
        set({ accessToken, refreshToken });
        if (accessToken) {
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        }
      },

      setUser: (user) => set({ user, isAuthenticated: !!user }),

      login: async (identifier, password) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post('/auth/login', { identifier, password });
          const { accessToken, refreshToken, user } = data.data;
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          set({ accessToken, refreshToken, user, isAuthenticated: true, isLoading: false });
          return { success: true };
        } catch (err) {
          set({ isLoading: false });
          return { success: false, message: err.response?.data?.message || 'Login failed' };
        }
      },

      logout: async () => {
        try {
          const { refreshToken } = get();
          if (refreshToken) await api.post('/auth/logout', { refreshToken });
        } catch { /* ignore */ } finally {
          delete api.defaults.headers.common['Authorization'];
          set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
        }
      },

      refreshAccessToken: async () => {
        const { refreshToken } = get();
        if (!refreshToken) return false;
        try {
          const { data } = await api.post('/auth/refresh-token', { refreshToken });
          const { accessToken: newAccess, refreshToken: newRefresh } = data.data;
          api.defaults.headers.common['Authorization'] = `Bearer ${newAccess}`;
          set({ accessToken: newAccess, refreshToken: newRefresh });
          return true;
        } catch {
          set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
          return false;
        }
      },

      updateUser: (updates) => set((state) => ({ user: { ...state.user, ...updates } })),
    }),
    {
      name: 'aurea-auth',
      partialize: (state) => ({
        user:          state.user,
        accessToken:   state.accessToken,
        refreshToken:  state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) {
          api.defaults.headers.common['Authorization'] = `Bearer ${state.accessToken}`;
        }
      },
    }
  )
);
