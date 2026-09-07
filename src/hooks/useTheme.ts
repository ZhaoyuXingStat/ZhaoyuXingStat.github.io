import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

function readPreference(): Theme | null {
  try {
    const saved = window.localStorage.getItem('zx-theme');
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

export function useTheme() {
  const [preference, setPreference] = useState<Theme | null>(readPreference);
  const [systemTheme, setSystemTheme] = useState<Theme>(() => window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const theme = preference ?? systemTheme;

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => setSystemTheme(media.matches ? 'dark' : 'light');
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'zx-theme' && event.key !== null) return;
      setPreference(event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null);
    };
    media.addEventListener('change', onSystemChange);
    window.addEventListener('storage', onStorage);
    return () => {
      media.removeEventListener('change', onSystemChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    if (preference) {
      try {
        window.localStorage.setItem('zx-theme', preference);
      } catch {
        // The theme still works when browser privacy settings disable storage.
      }
    }
  }, [theme, preference]);

  const toggleTheme = useCallback(() => setPreference(theme === 'light' ? 'dark' : 'light'), [theme]);
  return { theme, toggleTheme };
}
