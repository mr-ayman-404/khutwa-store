import type { Brand } from '../data/types';
import { useLang } from '../i18n/LangContext';

/** 'all' or a brand slug from the `brands` table. */
export type BrandFilterKey = string;

interface BrandLogoMarkProps {
  /** 'all' renders the grid glyph; otherwise a brand row from the `brands` table. */
  brand: Brand | 'all';
}

/**
 * Brand mark driven by `brands.logo_url`:
 * monochrome <img> (adaptive CSS filter) when a logo exists,
 * otherwise a clean localized typographic wordmark.
 */
export function BrandLogoMark({ brand }: BrandLogoMarkProps) {
  const { lang } = useLang();

  if (brand === 'all') {
    return (
      <svg
        height="18"
        width="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ display: 'block', flexShrink: 0 }}
      >
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </svg>
    );
  }

  if (brand.logoUrl) {
    return (
      <img
        src={brand.logoUrl}
        alt={brand.name.en}
        draggable={false}
        loading="lazy"
        decoding="async"
        className="brand-official-img"
      />
    );
  }

  const label = brand.name[lang] || brand.name.en;
  const isArabicText = /[\u0600-\u06FF]/.test(label);
  return <span className={`brand-wordmark-only${isArabicText ? ' is-ar' : ''}`}>{label}</span>;
}
