import { useState, useEffect, useCallback } from 'react';
import { PreferencesContext } from './preferencesContextInstance';

const applyTheme = () => {
  document.documentElement.classList.remove('dark');
};

export const PreferencesProvider = ({ children }) => {
  const theme = 'light';
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem('jb_lang') || 'ta';
  });
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(() => {
    return localStorage.getItem('jb_sidebar_collapsed') === 'true';
  });

  const setTheme = useCallback(() => {
    localStorage.setItem('jb_theme', 'light');
    applyTheme();
  }, []);

  const setLanguage = useCallback((newLang) => {
    const valid = newLang === 'ta' ? 'ta' : 'en';
    setLanguageState(valid);
    localStorage.setItem('jb_lang', valid);
    document.documentElement.lang = valid;
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'ta' ? 'ta' : 'en';
  }, [language]);

  const setSidebarCollapsed = useCallback((value) => {
    setSidebarCollapsedState((prev) => {
      const next = typeof value === 'function' ? value(prev) : Boolean(value);
      localStorage.setItem('jb_sidebar_collapsed', String(next));
      return next;
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('jb_theme', 'light');
    applyTheme();
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        setTheme,
        language,
        setLanguage,
        sidebarCollapsed,
        setSidebarCollapsed,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};
