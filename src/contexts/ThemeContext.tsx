import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/**
 * KHUTWA theme system (v7) — warm ivory (light) & warm charcoal (dark).
 *
 * - Manual toggle, persisted in `localStorage` under `khutwa-theme`.
 * - `'system'` (the default) follows `prefers-color-scheme` live.
 * - `index.html` applies the resolved theme before first paint (no flash);
 *   this provider keeps React state in sync and persists manual choices.
 */

export type ThemePreference = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'khutwa-theme';

function readStoredPreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    /* private mode — fall through */
  }
  return 'system';
}

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true;
}

function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'system') return systemPrefersDark() ? 'dark' : 'light';
  return pref;
}

function applyThemeToDocument(theme: 'light' | 'dark'): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', theme === 'dark' ? '#111110' : '#F6F4EF');
}

export interface ThemeContextValue {
  /** The stored preference — may be `'system'`. */
  preference: ThemePreference;
  /** The theme actually painted (`'light'` | `'dark'`). */
  theme: 'light' | 'dark';
  setPreference: (pref: ThemePreference) => void;
  /** Toggle between the two concrete themes and persist the choice. */
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);

  // Track live system changes while the preference is 'system'.
  useEffect(() => {
    if (preference !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeToDocument(resolveTheme('system'));
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [preference]);

  // Paint the resolved theme whenever the preference changes.
  useEffect(() => {
    applyThemeToDocument(resolveTheme(preference));
  }, [preference]);

  const theme = useMemo(() => resolveTheme(preference), [preference]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode — choice lasts for the session only */
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setPreference(resolveTheme(preference) === 'light' ? 'dark' : 'light');
  }, [preference, setPreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, theme, setPreference, toggleTheme }),
    [preference, theme, setPreference, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
