import { useState } from 'react';
import { Logo } from '../brand/Logo';
import { useLang } from '../i18n/LangContext';
import { LANGS } from '../i18n/dictionary';
import type { Lang } from '../i18n/dictionary';

/**
 * Three live header directions for Phase 2 (the v7 three-option rule).
 * They are rendered inside the Interface Components Preview page only —
 * the production header in Header.tsx stays untouched until a direction
 * is chosen. All three share the same tokens, logo, type and controls.
 */

export interface HeaderConceptProps {
  onMenuClick: () => void;
  menuOpen: boolean;
}

/** Demo bag counter until the cart is wired in Phase 3. */
const DEMO_CART_COUNT = 2;

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.35" />
      <path d="M12.2 12.2L15.8 15.8" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M3.4 6.2h11.2l.9 8.1a1.1 1.1 0 0 1-1.1 1.2H3.6a1.1 1.1 0 0 1-1.1-1.2l.9-8.1Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path d="M6.2 6.2V4.9a2.8 2.8 0 0 1 5.6 0v1.3" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="6.1" r="2.9" stroke="currentColor" strokeWidth="1.35" />
      <path
        d="M3.3 15.2c.5-2.9 2.8-4.5 5.7-4.5s5.2 1.6 5.7 4.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function MenuLines() {
  return (
    <span className="menu-lines" aria-hidden="true">
      <span />
      <span />
    </span>
  );
}

/** Language capsule — same behaviour as the live header toggle. */
function LangSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useLang();
  return (
    <div
      className={`lang-toggle${compact ? ' lang-toggle--compact' : ''}`}
      role="group"
      aria-label={t.nav.languageGroup}
    >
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
  );
}

function CartButton({ count = DEMO_CART_COUNT }: { count?: number }) {
  const { t } = useLang();
  return (
    <button type="button" className="ui-icon-btn ui-cart" aria-label={t.header.cartCount(count)} title={t.header.cart}>
      <BagIcon />
      <span className="ui-cart-count tnums" aria-hidden="true">
        {count}
      </span>
    </button>
  );
}

function HeaderSearch({ className }: { className?: string }) {
  const { t } = useLang();
  return (
    <label className={`ui-search${className ? ` ${className}` : ''}`}>
      <span className="ui-search-icon" aria-hidden="true">
        <SearchIcon />
      </span>
      <input
        type="text"
        inputMode="search"
        className="ui-search-input"
        placeholder={t.header.searchPlaceholder}
        aria-label={t.header.searchLabel}
        autoComplete="off"
      />
    </label>
  );
}

function BrandMark({ className }: { className?: string }) {
  const { t } = useLang();
  return (
    <button type="button" className={`hc-brand${className ? ` ${className}` : ''}`} aria-label={t.brand.name}>
      <Logo variant="mark" height={36} decorative />
    </button>
  );
}

function MenuPill({ onMenuClick, menuOpen, className }: HeaderConceptProps & { className?: string }) {
  const { t } = useLang();
  return (
    <button
      type="button"
      className={`menu-btn${className ? ` ${className}` : ''}`}
      onClick={onMenuClick}
      aria-label={t.nav.openMenu}
      aria-expanded={menuOpen}
      aria-controls="category-drawer"
    >
      <MenuLines />
      <span className="menu-btn-label">{t.nav.menuLabel}</span>
    </button>
  );
}

function MenuIconButton({ onMenuClick, menuOpen }: HeaderConceptProps) {
  const { t } = useLang();
  return (
    <button
      type="button"
      className="ui-icon-btn ui-narrow"
      onClick={onMenuClick}
      aria-label={t.nav.openMenu}
      aria-expanded={menuOpen}
      aria-controls="category-drawer"
    >
      <MenuLines />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* A · Full bar — reference direction (logo · search · all controls)   */
/* ------------------------------------------------------------------ */
export function HeaderConceptComplete({ onMenuClick, menuOpen }: HeaderConceptProps) {
  const { t } = useLang();
  return (
    <header className="hc hc-a">
      <div className="hc-inner">
        <BrandMark />
        <HeaderSearch className="hc-a-search ui-wide" />
        <div className="hc-a-actions">
          <button
            type="button"
            className="ui-icon-btn ui-narrow"
            aria-label={t.header.searchLabel}
            title={t.header.searchLabel}
          >
            <SearchIcon />
          </button>
          <button type="button" className="ui-account ui-wide">
            <UserIcon />
            <span>{t.header.accountGuest}</span>
          </button>
          <CartButton />
          <div className="ui-wide">
            <LangSwitch />
          </div>
          <MenuPill className="ui-wide" onMenuClick={onMenuClick} menuOpen={menuOpen} />
          <MenuIconButton onMenuClick={onMenuClick} menuOpen={menuOpen} />
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* B · Two-tier strip — utility strip over a quiet main bar            */
/* ------------------------------------------------------------------ */
export function HeaderConceptSplit({ onMenuClick, menuOpen }: HeaderConceptProps) {
  const { t } = useLang();
  return (
    <header className="hc hc-b">
      <div className="hc-b-utility ui-wide">
        <div className="hc-inner">
          <p className="hc-b-tagline">{t.header.tagline}</p>
          <div className="hc-b-utility-actions">
            <button type="button" className="ui-account ui-account--quiet">
              <UserIcon />
              <span>{t.header.accountGuest}</span>
            </button>
            <span className="hc-b-divider" aria-hidden="true" />
            <LangSwitch compact />
          </div>
        </div>
      </div>
      <div className="hc-b-main">
        <div className="hc-inner">
          <BrandMark />
          <HeaderSearch className="hc-b-search ui-wide" />
          <div className="hc-b-actions">
            <button
              type="button"
              className="ui-icon-btn ui-narrow"
              aria-label={t.header.searchLabel}
              title={t.header.searchLabel}
            >
              <SearchIcon />
            </button>
            <CartButton />
            <MenuPill className="ui-wide" onMenuClick={onMenuClick} menuOpen={menuOpen} />
            <MenuIconButton onMenuClick={onMenuClick} menuOpen={menuOpen} />
          </div>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* C · Centred emblem — symmetrical clusters around the logo           */
/* ------------------------------------------------------------------ */
export function HeaderConceptEmblem({ onMenuClick, menuOpen }: HeaderConceptProps) {
  const { t } = useLang();
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="hc hc-c">
      <div className="hc-c-bar">
        <div className="hc-c-side hc-c-start">
          <MenuPill className="ui-wide" onMenuClick={onMenuClick} menuOpen={menuOpen} />
          <MenuIconButton onMenuClick={onMenuClick} menuOpen={menuOpen} />
          <div className="ui-wide">
            <LangSwitch compact />
          </div>
        </div>

        <BrandMark className="hc-c-brand" />

        <div className="hc-c-side hc-c-end">
          <button
            type="button"
            className="ui-icon-btn"
            aria-label={t.header.searchLabel}
            title={t.header.searchLabel}
            aria-expanded={searchOpen}
            aria-controls="ui-emblem-search"
            onClick={() => setSearchOpen((open) => !open)}
          >
            <SearchIcon />
          </button>
          <button
            type="button"
            className="ui-account ui-account--compact ui-wide"
            aria-label={t.header.account}
            title={t.header.account}
          >
            <UserIcon />
          </button>
          <CartButton />
        </div>
      </div>

      {searchOpen && (
        <div className="hc-c-searchrow" id="ui-emblem-search">
          <div className="hc-inner">
            <HeaderSearch className="hc-c-search" />
            <button
              type="button"
              className="ui-icon-btn"
              onClick={() => setSearchOpen(false)}
              aria-label={t.header.closeSearch}
              title={t.header.closeSearch}
            >
              <CloseIcon />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
