import { useEffect, useMemo, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface KhutwaSelectProps {
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  /** Optional action button pinned at the bottom of the dropdown (e.g. "+ Add new brand"). */
  footerActionLabel?: string;
  onFooterAction?: (searchQuery: string) => void;
}

/**
 * Custom minimalist dropdown replacing ugly native OS <select> menus.
 * Frosted glass popover, animated chevron, optional search, keyboard + outside-click close.
 */
export function KhutwaSelect({
  value,
  options,
  onChange,
  placeholder = '—',
  searchPlaceholder = 'بحث…',
  searchable,
  footerActionLabel,
  onFooterAction,
}: KhutwaSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const showSearch = searchable ?? options.length >= 8;
  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    if (showSearch) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, showSearch]);

  return (
    <div ref={rootRef} className={`ksel${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="ksel-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ksel-value">{selected?.label ?? placeholder}</span>
        <svg
          className="ksel-chevron"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="ksel-menu" role="listbox">
          {showSearch && (
            <div className="ksel-search-wrap">
              <input
                ref={searchRef}
                type="text"
                className="ksel-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
              />
            </div>
          )}
          <div className="ksel-list">
            {filtered.length === 0 ? (
              <div className="ksel-empty">—</div>
            ) : (
              filtered.map((opt) => {
                const isActive = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={`ksel-option${isActive ? ' is-active' : ''}`}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                  >
                    <span className="ksel-option-label">{opt.label}</span>
                    {isActive && (
                      <svg
                        className="ksel-check"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </button>
                );
              })
            )}
          </div>
          {footerActionLabel && onFooterAction && (
            <button
              type="button"
              className="ksel-footer-action"
              onClick={() => {
                const q = query.trim();
                setOpen(false);
                onFooterAction(q);
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
              <span>{footerActionLabel}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
