import { create } from 'zustand';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { User } from '../types';

const ACCESS_TOKEN_KEY = 'hireme_access_token';
const REFRESH_TOKEN_KEY = 'hireme_refresh_token';

const tokenStorage = {
  getItem: async (key: string) => {
    if (Platform.OS === 'web') {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string) => {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string) => {
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isHydrated: boolean;
  setSession: (user: User, accessToken: string, refreshToken: string) => Promise<void>;
  setTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  setUser: (user: User | null) => void;
  clearSession: () => Promise<void>;
  hydrate: () => Promise<{ accessToken: string | null; refreshToken: string | null }>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isHydrated: false,

  setSession: async (user, accessToken, refreshToken) => {
    await Promise.all([
      tokenStorage.setItem(ACCESS_TOKEN_KEY, accessToken),
      tokenStorage.setItem(REFRESH_TOKEN_KEY, refreshToken),
    ]);
    set({ user, accessToken, refreshToken, isHydrated: true });
  },

  setTokens: async (accessToken, refreshToken) => {
    await Promise.all([
      tokenStorage.setItem(ACCESS_TOKEN_KEY, accessToken),
      tokenStorage.setItem(REFRESH_TOKEN_KEY, refreshToken),
    ]);
    set({ accessToken, refreshToken });
  },

  setUser: (user) => set({ user }),

  clearSession: async () => {
    await Promise.all([
      tokenStorage.removeItem(ACCESS_TOKEN_KEY).catch(() => {}),
      tokenStorage.removeItem(REFRESH_TOKEN_KEY).catch(() => {}),
    ]);
    set({ user: null, accessToken: null, refreshToken: null, isHydrated: true });
  },

  hydrate: async () => {
    try {
      const [accessToken, refreshToken] = await Promise.all([
        tokenStorage.getItem(ACCESS_TOKEN_KEY),
        tokenStorage.getItem(REFRESH_TOKEN_KEY),
      ]);
      set({ accessToken, refreshToken, isHydrated: true });
      return { accessToken, refreshToken };
    } catch {
      set({ accessToken: null, refreshToken: null, isHydrated: true });
      return { accessToken: null, refreshToken: null };
    }
  },
}));
