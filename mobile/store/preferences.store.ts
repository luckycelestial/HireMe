import { create } from 'zustand';
import { TRANSLATIONS, type AppLanguage } from '../constants/i18n';

interface PreferencesState {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: string) => string;
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  language: 'en',
  setLanguage: (language) => set({ language }),
  t: (key) => {
    const lang = get().language;
    return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
  },
}));
