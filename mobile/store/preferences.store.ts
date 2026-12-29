import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { TRANSLATIONS, type AppLanguage } from '../constants/i18n';

const LANG_KEY = 'hireme_lang';

async function saveLanguage(lang: AppLanguage) {
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      localStorage.setItem(LANG_KEY, lang);
    } else {
      await SecureStore.setItemAsync(LANG_KEY, lang);
    }
  } catch {
    // ignore storage errors
  }
}

export async function loadSavedLanguage(): Promise<AppLanguage | null> {
  try {
    const val =
      Platform.OS === 'web' && typeof localStorage !== 'undefined'
        ? localStorage.getItem(LANG_KEY)
        : await SecureStore.getItemAsync(LANG_KEY);
    return val === 'ta' || val === 'en' ? val : null;
  } catch {
    return null;
  }
}

interface PreferencesState {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: string) => string;
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  language: 'en',
  setLanguage: (language) => {
    set({ language });
    saveLanguage(language);
  },
  t: (key) => {
    const lang = get().language;
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
  },
}));
