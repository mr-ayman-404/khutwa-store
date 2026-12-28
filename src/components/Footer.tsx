import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useLang } from '../i18n/LangContext';
import { buildWhatsAppContactUrl } from '../lib/whatsapp';
import type { CategoryFilter, QuickCollection } from './CategoryDrawer';
import { WhatsAppIcon } from './Icons';
import '../styles/footer.css';

interface FooterProps {
  onSelectCategory?: (category: CategoryFilter) => void;
  onSelectCollection?: (collection: QuickCollection) => void;
  onOpenIdentity: () => void;
  onOpenInterface?: () => void;
}

/**
 * Ultra-Modern Bento Footer (Dark-Contrast Edition):
 * - No Khutwa logo, no tagline text, no payment badges.
 * - Per-tile cursor spotlight glow + staggered spring-scale entrance.
 * - Full-width tactile social tiles flooding with official brand colors on hover.
 */
export function Footer({
  onSelectCategory,
  onSelectCollection,
  onOpenIdentity,
}: FooterProps) {
  const { lang, t } = useLang();
  const isAr = lang === 'ar';
  const contactUrl = buildWhatsAppContactUrl(lang);

  const rootRef = useRef<HTMLDivElement>(null);
  const adminClickRef = useRef<{ count: number; timer: number | null }>({ count: 0, timer: null });
  const [inView, setInView] = useState(false);

  const handleRightsClick = () => {
    const ref = adminClickRef.current;
    ref.count += 1;
    if (ref.timer) window.clearTimeout(ref.timer);
    if (ref.count >= 3) {
      ref.count = 0;
      window.location.hash = '#/admin/login';
      return;
    }
    ref.timer = window.setTimeout(() => {
      ref.count = 0;
    }, 900);
  };

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleTileMove = (e: MouseEvent<HTMLDivElement>) => {
    const tile = e.currentTarget;
    const rect = tile.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    tile.style.setProperty('--tx', `${x.toFixed(1)}%`);
    tile.style.setProperty('--ty', `${y.toFixed(1)}%`);
    tile.style.setProperty('--t-glow', '1');
  };

  const handleTileLeave = (e: MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--t-glow', '0');
  };

  const jumpToCollection = (collection: QuickCollection) => {
    onSelectCategory?.('all');
    onSelectCollection?.(collection);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToCategory = (cat: CategoryFilter) => {
    onSelectCollection?.('all');
    onSelectCategory?.(cat);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const dirArrow = isAr ? '↖' : '↗';

  return (
    <footer className="khutwa-footer-shell">
      <div
        ref={rootRef}
        className={`khutwa-bento-footer${inView ? ' is-in-view' : ''}`}
      >
        <div className="khutwa-bento-aurora" aria-hidden="true" />

        <div className="khutwa-bento-grid">
          {/* Tile 1: Modern interactive navigation pills */}
          <div
            className="khutwa-bento-tile"
            onMouseMove={handleTileMove}
            onMouseLeave={handleTileLeave}
          >
            <h3 className="khutwa-bento-kicker">{t.footer.quickLinks}</h3>
            <div className="khutwa-bento-pills">
              <button
                type="button"
                className="khutwa-nav-pill"
                onClick={() => jumpToCategory('all')}
              >
                <span>{isAr ? 'جميع التشكيلات' : 'All collections'}</span>
                <span className="khutwa-nav-pill-arrow" aria-hidden="true">{dirArrow}</span>
              </button>
              <button
                type="button"
                className="khutwa-nav-pill"
                onClick={() => jumpToCollection('offers')}
              >
                <span>{isAr ? 'عروض خاصة' : 'Special offers'}</span>
                <span className="khutwa-nav-pill-arrow" aria-hidden="true">{dirArrow}</span>
              </button>
              <button
                type="button"
                className="khutwa-nav-pill"
                onClick={() => jumpToCollection('new')}
              >
                <span>{isAr ? 'منتجات جديدة' : 'New arrivals'}</span>
                <span className="khutwa-nav-pill-arrow" aria-hidden="true">{dirArrow}</span>
              </button>
              <button
                type="button"
                className="khutwa-nav-pill"
                onClick={onOpenIdentity}
              >
                <span>{t.nav.identityLink}</span>
                <span className="khutwa-nav-pill-arrow" aria-hidden="true">{dirArrow}</span>
              </button>
            </div>
          </div>

          {/* Tile 2: Direct Customer Service */}
          <div
            className="khutwa-bento-tile"
            onMouseMove={handleTileMove}
            onMouseLeave={handleTileLeave}
          >
            <h3 className="khutwa-bento-kicker">
              <span className="khutwa-live-dot" aria-hidden="true" />
              <span>{t.footer.customerService}</span>
            </h3>

            <a
              href={contactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="khutwa-service-cta"
            >
              <span className="khutwa-service-cta-lead">
                <WhatsAppIcon size={18} />
                <span>{isAr ? 'تواصل عبر الواتساب' : 'Chat on WhatsApp'}</span>
              </span>
              <span aria-hidden="true">{dirArrow}</span>
            </a>

            <div className="khutwa-service-meta">
              <span className="khutwa-service-line">{t.footer.policies}</span>
              <span className="khutwa-service-line">{t.footer.shipping}</span>
            </div>
          </div>

          {/* Tile 3: Tactile Social Tiles with Official Brand-Color Flood */}
          <div
            className="khutwa-bento-tile"
            onMouseMove={handleTileMove}
            onMouseLeave={handleTileLeave}
          >
            <h3 className="khutwa-bento-kicker">{t.footer.followUs}</h3>

            <div className="khutwa-social-stack">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="khutwa-social-tile is-instagram"
                aria-label="Instagram"
              >
                <span className="khutwa-social-tile-lead">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  <span>Instagram</span>
                </span>
                <span className="khutwa-social-tile-arrow" aria-hidden="true">{dirArrow}</span>
              </a>

              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                className="khutwa-social-tile is-x"
                aria-label="X"
              >
                <span className="khutwa-social-tile-lead">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.95"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 4l11.733 16h4.267l-11.733-16zM4 20l6.768-6.768m2.46-2.46L20 4" />
                  </svg>
                  <span>X</span>
                </span>
                <span className="khutwa-social-tile-arrow" aria-hidden="true">{dirArrow}</span>
              </a>

              <a
                href={contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="khutwa-social-tile is-whatsapp"
                aria-label="WhatsApp"
              >
                <span className="khutwa-social-tile-lead">
                  <WhatsAppIcon size={18} />
                  <span>WhatsApp</span>
                </span>
                <span className="khutwa-social-tile-arrow" aria-hidden="true">{dirArrow}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Dock */}
        <div className="khutwa-bento-dock">
          <p className="khutwa-dock-rights" onClick={handleRightsClick}>{t.footer.rights}</p>
          <button
            type="button"
            className="khutwa-dock-top"
            onClick={scrollToTop}
            aria-label={isAr ? 'العودة للأعلى' : 'Back to top'}
          >
            <span>{isAr ? 'الأعلى' : 'Back to top'}</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  );
}
