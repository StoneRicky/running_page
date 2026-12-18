import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { DEFAULT_THEME } from '@/config';

export type ThemeMode = 'system' | 'light' | 'dark';

const COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)';

function subscribeSystemTheme(callback: () => void) {
  const mql = window.matchMedia(COLOR_SCHEME_QUERY);
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getSystemDarkSnapshot() {
  return window.matchMedia(COLOR_SCHEME_QUERY).matches;
}

function getSystemDarkServerSnapshot() {
  return false;
}

function readInitialMode(): ThemeMode {
  if (typeof window === 'undefined') {
    return DEFAULT_THEME;
  }
  const stored = localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return DEFAULT_THEME;
}

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(readInitialMode);
  const systemDark = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemDarkSnapshot,
    getSystemDarkServerSnapshot
  );

  const dark = mode === 'system' ? systemDark : mode === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#09090b' : '#fafafa');
  }, [dark]);

  const toggle = useCallback(() => {
    setMode((prev) => {
      const prevIsDark = prev === 'system' ? systemDark : prev === 'dark';
      const next: ThemeMode =
        prev !== 'system' && prevIsDark !== systemDark
          ? 'system'
          : prevIsDark
            ? 'light'
            : 'dark';

      if (next === DEFAULT_THEME) {
        localStorage.removeItem('theme');
      } else {
        localStorage.setItem('theme', next);
      }
      return next;
    });
  }, [systemDark]);

  return { dark, mode, toggle };
}
