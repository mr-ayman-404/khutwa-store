import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';
import { LANGS } from '../i18n/dictionary';
import type { Lang } from '../i18n/dictionary';
import { useLang } from '../i18n/LangContext';
import type { ShoeCategory } from '../data/types';
import { buildWhatsAppContactUrl } from '../lib/whatsapp';
import { CheckIcon, ChevronDownIcon, CloseIcon, UserIcon, WhatsAppIcon } from './Icons';
import { ThemeToggle } from './ThemeToggle';

export type CategoryFilter = 'all' | ShoeCategory;
export type QuickCollection = 'all' | 'offers' | 'new';

interface CategoryDrawerProps {
  open: boolean;
  activeCategory: CategoryFilter;
  activeCollection?: QuickCollection;
  counts: Record<CategoryFilter, number>;
  offersCount?: number;
  newCount?: number;
  activeGender?: 'all' | 'men' | 'women' | 'kids' | 'unisex';
  onGenderChange?: (gender: 'all' | 'men' | 'women' | 'kids' | 'unisex') => void;
  onSelectCategory: (category: CategoryFilter) => void;
  onSelectCollection?: (collection: QuickCollection) => void;
  onClose: () => void;
  onOpenIdentity: () => void;
  onOpenInterface?: () => void;
  /** Optional legacy slot */
  filterSlot?: ReactNode;
  /** Drill-down sub-views keyed by topic id (Namshi style inside mowa.studio card) */
  drillPanels?: Record<string, { label: string; count?: number; content: ReactNode }>;
}

/**
 * Floating Menu Card — exact mowa.studio visual style + Namshi drill-down navigation:
 * - Zero ugly scrollbar (clean hidden scroll)
 * - Clean frosted-glass rounded card (22px, right side in RTL)
 * - Main view shows clean scannable topics with chevron; tapping a topic drills into
 *   its dedicated sub-screen with a "‹ رجوع" back bar — just like Namshi's menu!
 */
export function CategoryDrawer({
  open,
  activeGender = 'all',
  onGenderChange,
  onClose,
  filterSlot,
  drillPanels,
}: CategoryDrawerProps) {
  const { lang, setLang, t } = useLang();
  const { theme } = useTheme();
  const isAr = lang === 'ar';
  const [subKey, setSubKey] = useState<string | null>(null);
  const [deptOpen, setDeptOpen] = useState(false);
  const [anchorStyle, setAnchorStyle] = useState<CSSProperties | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollEdges, setScrollEdges] = useState<{ canUp: boolean; canDown: boolean }>({
    canUp: false,
    canDown: false,
  });

  const deptOptions: { value: 'all' | 'men' | 'women' | 'kids' | 'unisex'; label: string }[] = [
    { value: 'all', label: isAr ? 'الكل' : 'All' },
    { value: 'men', label: isAr ? 'رجالي' : 'Men' },
    { value: 'women', label: isAr ? 'نسائي' : 'Women' },
    { value: 'kids', label: isAr ? 'أطفال' : 'Kids' },
  ];
  const currentDeptLabel = deptOptions.find((o) => o.value === activeGender)?.label ?? deptOptions[0].label;

  useLayoutEffect(() => {
    if (!open) {
      setAnchorStyle(undefined);
      return;
    }

    const updateAnchor = () => {
      const btn = document.querySelector<HTMLElement>('.menu-btn[aria-controls="category-drawer"]');
      if (!btn) {
        setAnchorStyle(undefined);
        return;
      }
      const rect = btn.getBoundingClientRect();
      const vw = document.documentElement.clientWidth || window.innerWidth;
      const vh = window.innerHeight;
      const margin = 12;
      const targetWidth = vw >= 1024 ? 350 : vw >= 640 ? 336 : 320;
      const menuWidth = Math.min(targetWidth, vw - margin * 2);
      const top = Math.max(margin, Math.round(rect.bottom + 10));
      const maxHeight = Math.max(220, Math.min(640, vh - top - margin));

      // Align menu edge with the trigger button and clamp inside the visible viewport
      let left: number;
      if (document.documentElement.dir === 'rtl') {
        left = rect.left;
      } else {
        left = rect.right - menuWidth;
      }
      left = Math.round(Math.max(margin, Math.min(left, vw - menuWidth - margin)));

      setAnchorStyle({
        top: `${top}px`,
        left: `${left}px`,
        right: 'auto',
        width: `${menuWidth}px`,
        maxHeight: `${maxHeight}px`,
      });
    };

    updateAnchor();
    window.addEventListener('resize', updateAnchor);
    window.addEventListener('scroll', updateAnchor, { passive: true });
    return () => {
      window.removeEventListener('resize', updateAnchor);
      window.removeEventListener('scroll', updateAnchor);
    };
  }, [open, lang]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (!el) return;

    const updateEdges = () => {
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      setScrollEdges({
        canUp: el.scrollTop > 4,
        canDown: maxScroll > 4 && el.scrollTop < maxScroll - 4,
      });
    };

    updateEdges();
    el.addEventListener('scroll', updateEdges, { passive: true });
    window.addEventListener('resize', updateEdges);

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateEdges);
      ro.observe(el);
    }

    let mo: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => requestAnimationFrame(updateEdges));
      mo.observe(el, { childList: true, subtree: true, attributes: true });
    }

    return () => {
      el.removeEventListener('scroll', updateEdges);
      window.removeEventListener('resize', updateEdges);
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [open, subKey, deptOpen, anchorStyle]);

  const scrollMenuBy = (direction: 'up' | 'down') => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(200, Math.round(el.clientHeight * 0.6));
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const target =
      direction === 'down'
        ? Math.min(maxScroll, el.scrollTop + step)
        : Math.max(0, el.scrollTop - step);
    el.scrollTo({ top: target, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!open) {
      setSubKey(null);
      setDeptOpen(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (subKey) setSubKey(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, subKey, onClose]);

  if (!open) return null;

  const contactUrl = buildWhatsAppContactUrl(lang);
  const activePanel = subKey && drillPanels ? drillPanels[subKey] : null;

  return createPortal(
    <>
      <div className="mowa-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        id="category-drawer"
        className="mowa-menu-card mowa-menu-card--filters"
        role="dialog"
        aria-modal="true"
        aria-label={t.drawer.title}
        style={anchorStyle}
      >
        <div className="mowa-menu-top-pill">
          <span className="mowa-menu-top-label">
            {activePanel ? activePanel.label : isAr ? 'القائمة والأقسام' : 'Menu'}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
            {(() => {
              let isAdmin = false;
              try {
                isAdmin = typeof localStorage !== 'undefined' && localStorage.getItem('khutwa-admin-session') === '1';
              } catch {
                isAdmin = false;
              }
              const label = isAdmin ? (isAr ? 'أدمن' : 'Admin') : t.header.accountGuest;
              return (
                <button
                  type="button"
                  className="header-guest-pill"
                  style={{ display: 'inline-flex', height: 28, paddingInline: 10, fontSize: 11.5, cursor: 'pointer' }}
                  onClick={() => {
                    onClose();
                    window.location.hash = isAdmin ? '#/admin' : '#/admin/login';
                  }}
                  aria-label={label}
                >
                  <UserIcon size={13} />
                  <span>{label}</span>
                </button>
              );
            })()}
            <button
              type="button"
              className="mowa-menu-close"
              onClick={onClose}
              aria-label={t.nav.closeMenu}
            >
              <CloseIcon size={15} />
            </button>
          </div>
        </div>

        <div className="mowa-menu-scroll-shell">
          <div className={`mowa-scroll-edge is-up${scrollEdges.canUp ? ' is-visible' : ''}`}>
            <button
              type="button"
              className="mowa-scroll-btn"
              onClick={() => scrollMenuBy('up')}
              aria-label={isAr ? 'تمرير للأعلى' : 'Scroll up'}
              tabIndex={scrollEdges.canUp ? 0 : -1}
            >
              <ChevronDownIcon size={15} className="mowa-scroll-icon-up" />
            </button>
          </div>

          <div ref={scrollRef} className="mowa-menu-scroll">
          {activePanel ? (
            <div className="mowa-drill-subview">
              <button
                type="button"
                className="mowa-drill-back"
                onClick={() => setSubKey(null)}
              >
                <span aria-hidden="true">{isAr ? '→' : '←'}</span>
                <span>{isAr ? 'العودة إلى الأقسام' : 'Back to Menu'}</span>
              </button>
              <div className="mowa-drill-content">
                {activePanel.content}
              </div>
            </div>
          ) : (
            <>
              {onGenderChange && (
                <div className="namshi-panel-dept" style={{ padding: '6px 8px 10px', borderBottom: '1px solid var(--color-line)' }}>
                  <span className="mowa-menu-top-label" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-ink)' }}>
                    {isAr ? 'الأقسام' : 'Departments'}
                  </span>
                  <div className="custom-dept-wrap">
                    <button
                      type="button"
                      className={`custom-dept-trigger${deptOpen ? ' is-open' : ''}`}
                      onClick={() => setDeptOpen((v) => !v)}
                      aria-expanded={deptOpen}
                      aria-haspopup="listbox"
                    >
                      <span>{currentDeptLabel}</span>
                      <ChevronDownIcon size={14} className={`custom-dept-chevron${deptOpen ? ' is-open' : ''}`} />
                    </button>
                    {deptOpen && (
                      <div className="custom-dept-menu" role="listbox" aria-label={isAr ? 'القسم' : 'Department'}>
                        {deptOptions.map((opt) => {
                          const isSelected = activeGender === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              className={`custom-dept-option${isSelected ? ' is-active' : ''}`}
                              onClick={() => {
                                onGenderChange(opt.value);
                                setDeptOpen(false);
                              }}
                            >
                              <span>{opt.label}</span>
                              {isSelected && <CheckIcon size={14} />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {drillPanels ? (
                <div className="mowa-menu-list">
                  {Object.entries(drillPanels).map(([key, panel]) => (
                    <button
                      key={key}
                      type="button"
                      className="mowa-drill-row"
                      onClick={() => setSubKey(key)}
                    >
                      <span>{panel.label}</span>
                      <span className="mowa-drill-row-meta">
                        {typeof panel.count === 'number' && panel.count > 0 && (
                          <span className="mowa-active-dot" aria-hidden="true" />
                        )}
                        <span className="mowa-drill-chevron" aria-hidden="true">
                          {isAr ? '‹' : '›'}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                filterSlot
              )}

              <div className="mowa-menu-list mowa-menu-list--secondary">
                <a
                  href={contactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mowa-menu-item mowa-menu-item--wa"
                >
                  <span className="mowa-menu-item-label">
                    <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                  </span>
                  <span className="mowa-menu-item-trail" aria-hidden="true">
                    <WhatsAppIcon size={16} />
                  </span>
                </a>
              </div>
            </>
          )}
          </div>

          <div className={`mowa-scroll-edge is-down${scrollEdges.canDown ? ' is-visible' : ''}`}>
            <button
              type="button"
              className="mowa-scroll-btn"
              onClick={() => scrollMenuBy('down')}
              aria-label={isAr ? 'تمرير للأسفل' : 'Scroll down'}
              tabIndex={scrollEdges.canDown ? 0 : -1}
            >
              <ChevronDownIcon size={15} />
            </button>
          </div>
        </div>

        <div className="mowa-menu-prefs">
          <div className="mowa-pref-item">
            <ThemeToggle />
            <span className="mowa-pref-text">
              {isAr ? (theme === 'dark' ? 'داكن' : 'فاتح') : theme === 'dark' ? 'Dark' : 'Light'}
            </span>
          </div>
          <div className="lang-toggle" role="group" aria-label={t.nav.languageGroup}>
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
        </div>
      </aside>
    </>,
    document.body,
  );
}
