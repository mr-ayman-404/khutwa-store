import { useTheme } from '../contexts/ThemeContext';
import { useLang } from '../i18n/LangContext';
import { MoonIcon, SunIcon } from './Icons';

/**
 * KHUTWA theme toggle (v7) — sun / moon vector button that toggles
 * between warm ivory (light) and warm obsidian (dark) smoothly.
 */
interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const { lang } = useLang();
  const isDark = theme === 'dark';

  const label =
    lang === 'ar'
      ? isDark
        ? 'التبديل إلى الثيم الفاتح'
        : 'التبديل إلى الثيم الداكن'
      : isDark
        ? 'Switch to light theme'
        : 'Switch to dark theme';

  return (
    <button
      type="button"
      className={`theme-toggle${className ? ` ${className}` : ''}`}
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
    >
      {isDark ? <SunIcon size={17} /> : <MoonIcon size={17} />}
    </button>
  );
}
