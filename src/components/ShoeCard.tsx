import { useState, type CSSProperties } from 'react';
import { useProducts } from '../contexts/ProductsContext';
import { productSrcSet, toThumb } from '../lib/image';
import { useLang } from '../i18n/LangContext';
import type { ShoeProduct } from '../data/types';
import { FavoriteButton } from './FavoriteButton';
import '../styles/shoe-card.css';

interface ShoeCardProps {
  shoe: ShoeProduct;
  isWide?: boolean;
  /** Stagger step (0-based) for the scroll-reveal transition. Omit to render visible immediately. */
  revealIndex?: number;
  onSelect: (shoe: ShoeProduct) => void;
}

/**
 * KHUTWA Frosted Dock Product Card (02):
 * - Unified rounded studio tile (24px) with frosted inner caption dock.
 * - Single top badge (sale % takes priority over NEW) + quiet FavoriteButton.
 * - Strictly 2 lines in the dock: name + single golden star rating, price + interactive swatches.
 */
export function ShoeCard({ shoe, isWide = false, revealIndex, onSelect }: ShoeCardProps) {
  const { lang, t } = useLang();
  const { prefetchProduct } = useProducts();
  const isAr = lang === 'ar';

  const [activeColourId, setActiveColourId] = useState<string>(shoe.colours[0]?.id ?? '');
  const [fullBleed, setFullBleed] = useState(false);
  const activeColour = shoe.colours.find((c) => c.id === activeColourId) ?? shoe.colours[0];
  const rawPrimarySrc = activeColour?.images.side ?? '';
  const primarySrc = toThumb(rawPrimarySrc);
  const srcSet = productSrcSet(rawPrimarySrc);

  const formattedPrice = shoe.priceSar.toLocaleString('en-US');
  const hasDiscount = Boolean(shoe.oldPriceSar && shoe.oldPriceSar > shoe.priceSar);
  const discountPct =
    hasDiscount && shoe.oldPriceSar
      ? Math.round(((shoe.oldPriceSar - shoe.priceSar) / shoe.oldPriceSar) * 100)
      : 0;

  const cardName = shoe.name[lang];
  const maxSwatches = 4;
  const visibleColours = shoe.colours.slice(0, maxSwatches);
  const extraCount = shoe.colours.length - maxSwatches;

  return (
    <article
      className={`sc-glass${isWide ? ' is-wide' : ''}`}
      data-reveal={revealIndex !== undefined ? '' : undefined}
      style={
        revealIndex !== undefined
          ? ({ '--reveal-i': Math.min(revealIndex, 4) } as CSSProperties)
          : undefined
      }
    >
      {/* Full-card accessible button to open product details */}
      <button
        type="button"
        className="sc-glass-overlay-trigger"
        onClick={() => onSelect(shoe)}
        onPointerEnter={() => prefetchProduct(shoe.id)}
        onFocus={() => prefetchProduct(shoe.id)}
        aria-label={`${cardName} — ${formattedPrice} ${t.home.currency}`}
      />

      {/* Studio shoe layer */}
      <div className="sc-glass-media">
        <img
          src={primarySrc}
          srcSet={srcSet}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          alt={cardName}
          loading={revealIndex !== undefined && revealIndex < 2 ? 'eager' : 'lazy'}
          fetchPriority={revealIndex !== undefined && revealIndex < 2 ? 'high' : undefined}
          decoding="async"
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth > 0 && el.naturalHeight > 0) {
              const ratio = el.naturalWidth / el.naturalHeight;
              // Exact match for images framed inside the admin 4:4.2 cropper (1000x1050)
              setFullBleed(Math.abs(ratio - 1000 / 1050) < 0.02);
            }
          }}
          className={`sc-glass-img${fullBleed ? ' is-full-bleed' : ''}`}
        />
      </div>

      {/* Top row: single badge + quiet heart */}
      <div className="sc-glass-top">
        {hasDiscount ? (
          <span className="sc-glass-badge is-sale tnums">
            <bdi dir="ltr">-{discountPct}%</bdi>
          </span>
        ) : shoe.isNew ? (
          <span className="sc-glass-badge">
            {isAr ? 'جديد' : 'NEW'}
          </span>
        ) : (
          <span />
        )}

        <FavoriteButton shoeId={shoe.id} className="sc-glass-heart" />
      </div>

      {/* Frosted glass caption dock — strictly 2 lines */}
      <div className="sc-glass-dock">
        <div className="sc-glass-row-1">
          <h3 className="sc-glass-name">{cardName}</h3>
          <span className="sc-glass-rating tnums" aria-label={`${shoe.rating.toFixed(1)} / 5`}>
            <span className="sc-glass-star" aria-hidden="true">★</span>
            {shoe.rating.toFixed(1)}
          </span>
        </div>

        <div className="sc-glass-row-2">
          <p className="sc-glass-price-group tnums">
            <span className="sc-glass-price">
              <bdi>{formattedPrice}</bdi>
              <bdi className="sc-glass-currency">{t.home.currency}</bdi>
            </span>
            {hasDiscount && shoe.oldPriceSar && (
              <span className="sc-glass-old-price">
                <bdi>{shoe.oldPriceSar.toLocaleString('en-US')}</bdi>
              </span>
            )}
          </p>

          <span
            className="sc-glass-swatches"
            role="group"
            aria-label={t.home.coloursAvailable(shoe.colours.length)}
          >
            {visibleColours.map((c) => {
              const isActive = c.id === activeColour.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className="sc-glass-swatch"
                  style={{ background: c.hex }}
                  title={c.name[lang]}
                  aria-label={c.name[lang]}
                  aria-pressed={isActive}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveColourId(c.id);
                  }}
                />
              );
            })}
            {extraCount > 0 && (
              <span className="sc-glass-swatch-more tnums">+{extraCount}</span>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}
