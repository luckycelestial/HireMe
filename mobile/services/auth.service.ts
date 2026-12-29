import { api } from '../lib/api';
import type { User } from '../types';

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: 'candidate';
  location?: string;
  district?: string;
  qualification?: string;
  preferredLanguage?: 'en' | 'ta';
}

export const authService = {
  login: async (payload: LoginPayload) => {
    const res = await api.post('/auth/login', payload);
    return res.data.data as { user: User; accessToken: string; refreshToken: string };
  },

  register: async (payload: RegisterPayload) => {
    const res = await api.post('/auth/register', payload);
    return res.data.data as { user: User; accessToken: string; refreshToken: string };
  },

  logout: async (refreshToken?: string | null) => {
    if (!refreshToken) return;
    await api.post('/auth/logout', { refreshToken }).catch(() => {});
  },

  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data.data as { user: User; applicationCount?: number };
  },

  updateProfile: async (payload: Partial<User>) => {
    const res = await api.put('/auth/profile', payload);
    return res.data.data as { user: User };
  },

  forgotPassword: async (email: string) => {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data as { success: boolean; message: string };
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await api.put('/auth/change-password', { currentPassword, newPassword });
    return res.data as { success: boolean; message: string };
  },

  startWhatsappLogin: async (payload: { role?: 'candidate' | 'company'; preferredLanguage?: 'en' | 'ta' }) => {
    const res = await api.post('/auth/whatsapp/start', payload);
    return res.data.data as {
      sessionId: string;
      code: string;
      prefillText: string;
      waUrl: string | null;
      expiresAt: string;
      configured: boolean;
    };
  },

  getWhatsappLoginStatus: async (sessionId: string) => {
    const res = await api.get(`/auth/whatsapp/status/${sessionId}`);
    return res.data.data as {
      status: 'pending' | 'authenticated' | 'consumed' | 'expired';
      user?: User;
      accessToken?: string;
      refreshToken?: string;
      isNewUser?: boolean;
    };
  },
};
