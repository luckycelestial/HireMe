import { useState, useEffect, useCallback } from 'react';
import { PreferencesContext } from './preferencesContextInstance';

const applyTheme = (theme) => {
  const root = document.documentElement;
  if (
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  ) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
};

export const PreferencesProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    return localStorage.getItem('jb_theme') || 'system';
  });
  const [language, setLanguageState] = useState(() => {
    return localStorage.getItem('jb_lang') || 'ta';
  });
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(() => {
    return localStorage.getItem('jb_sidebar_collapsed') === 'true';
  });

  const setTheme = useCallback((newTheme) => {
    setThemeState(newTheme);
    localStorage.setItem('jb_theme', newTheme);
    applyTheme(newTheme);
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

  // Apply theme on mount and listen for system changes
  useEffect(() => {
    applyTheme(theme);

    if (theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => applyTheme('system');
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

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
