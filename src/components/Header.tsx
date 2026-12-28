import { Logo } from '../brand/Logo';
import { useLang } from '../i18n/LangContext';
import { LANGS } from '../i18n/dictionary';
import type { Lang } from '../i18n/dictionary';
import { CartButton } from './CartButton';
import { FavoritesButton } from './FavoritesButton';
import { UserIcon } from './Icons';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  /** Whether the navigation drawer is currently open */
  isDrawerOpen?: boolean;
  /** Toggle/open the navigation drawer (omitted on secondary views) */
  onOpenDrawer?: () => void;
  /** Clicking the brand logo returns home / resets view */
  onBrandClick?: () => void;
  /** Optional back action shown instead of the drawer button on secondary views */
  onBack?: () => void;
  backLabel?: string;
  /** Explicitly force admin badge on the account pill (used inside /#/admin) */
  isAdminView?: boolean;
}

function readAdminHint(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('khutwa-admin-session') === '1';
  } catch {
    return false;
  }
}

/**
 * Production Header (Phase 1 cleaned):
 * Logo · Shopping bag counter · Guest pill · Theme toggle · Language switch · Menu trigger.
 * (Search icon removed because the search bar sits directly below; Favorites moved into the Menu.)
 */
export function Header({
  isDrawerOpen = false,
  onOpenDrawer,
  onBrandClick,
  onBack,
  backLabel,
  isAdminView = false,
}: HeaderProps) {
  const { lang, setLang, t } = useLang();
  const isAdmin = isAdminView || readAdminHint();
  const accountLabel = isAdmin ? (lang === 'ar' ? 'أدمن' : 'Admin') : t.header.accountGuest;

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={onBrandClick}
          aria-label={t.brand.name}
        >
          <Logo variant="mark" height={38} decorative />
        </button>

        <div className="header-actions">
          <FavoritesButton />
          <CartButton />

          {!onBack && (
            <button
              type="button"
              className="header-guest-pill"
              onClick={() => {
                window.location.hash = isAdmin ? '#/admin' : '#/admin/login';
              }}
              aria-label={accountLabel}
              style={{ cursor: 'pointer' }}
            >
              <UserIcon size={15} />
              <span>{accountLabel}</span>
            </button>
          )}

          <ThemeToggle />

          <div className="lang-toggle header-lang-toggle" role="group" aria-label={t.nav.languageGroup}>
            {LANGS.map((l: Lang) => (
              <button
                key={l}
                type="button"
                className={`lang-btn${lang === l ? ' is-active' : ''}`}
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>

          {onBack ? (
            <button type="button" className="btn-text header-back-btn" onClick={onBack}>
              <span className="dir-arrow-inline" aria-hidden="true">←</span>
              <span>{backLabel ?? t.nav.backToCatalog}</span>
            </button>
          ) : onOpenDrawer ? (
            <button
              type="button"
              className="menu-btn"
              onClick={onOpenDrawer}
              aria-label={t.nav.openMenu}
              aria-expanded={isDrawerOpen}
              aria-controls="category-drawer"
            >
              <span className="menu-lines" aria-hidden="true">
                <span />
                <span />
              </span>
              <span className="menu-btn-label">{t.nav.menuLabel}</span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
