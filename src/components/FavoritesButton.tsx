import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFavourites } from '../contexts/FavoriteContext';
import { useProducts } from '../contexts/ProductsContext';
import type { ShoeProduct } from '../data/types';
import { useLang } from '../i18n/LangContext';
import { CloseIcon, HeartIcon, TrashIcon } from './Icons';

/**
 * KHUTWA Favourites button + full-height slide-out drawer (rendered via Portal
 * so it escapes the sticky header's backdrop-filter containing block).
 */
interface FavoritesButtonProps {
  /** Render as a compact icon button (header) or a full row (inside Menu) */
  variant?: 'icon' | 'menu-row';
}

export function FavoritesButton({ variant = 'icon' }: FavoritesButtonProps) {
  const { products: SHOES, status: catalogStatus } = useProducts();
  const { favouriteIds, toggleFavourite } = useFavourites();
  const { lang, t } = useLang();
  const isAr = lang === 'ar';
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  const handleClose = () => {
    if (closing || !open) return;
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 230);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, closing]);

  const { savedShoes, orphanedIds } = useMemo(() => {
    const matched: ShoeProduct[] = [];
    const orphaned: string[] = [];
    for (const id of favouriteIds) {
      const shoe = SHOES.find((s) => s.id === id);
      if (shoe) matched.push(shoe);
      else orphaned.push(id);
    }
    return { savedShoes: matched, orphanedIds: orphaned };
  }, [favouriteIds, SHOES]);

  // Unified counter: counts only items actually present in the live catalog
  const count = savedShoes.length;
  const showOrphans = catalogStatus === 'ready' && orphanedIds.length > 0;

  const openShoe = (shoeId: string) => {
    handleClose();
    setTimeout(() => {
      window.location.hash = `#/product/${shoeId}`;
    }, 120);
  };

  return (
    <>
      {variant === 'menu-row' ? (
        <button
          type="button"
          className={`mowa-menu-item fav-menu-row${count > 0 ? ' has-items' : ''}`}
          onClick={() => setOpen(true)}
          aria-label={t.header.favouritesCount(count)}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          <span className="mowa-menu-item-label">
            <HeartIcon size={16} filled={count > 0} className="fav-menu-heart" />
            <span>{t.header.favourites}</span>
          </span>
          <span className="mowa-menu-item-trail" aria-hidden="true">
            {count > 0 && <span className="fav-menu-count tnums">{count}</span>}
          </span>
        </button>
      ) : (
        <button
          type="button"
          className={`header-icon-btn fav-header-btn${count > 0 ? ' has-items' : ''}`}
          onClick={() => setOpen(true)}
          aria-label={t.header.favouritesCount(count)}
          aria-expanded={open}
          aria-haspopup="dialog"
          title={t.header.favourites}
        >
          <HeartIcon size={17} filled={count > 0} />
          {count > 0 && (
            <span className="cart-badge fav-badge tnums" aria-hidden="true">
              {count}
            </span>
          )}
        </button>
      )}

      {(open || closing) &&
        createPortal(
          <>
            <div className={`cart-drawer-overlay${closing ? ' is-closing' : ''}`} onClick={handleClose} aria-hidden="true" />
            <aside
              className={`cart-drawer fav-drawer${closing ? ' is-closing' : ''}`}
              role="dialog"
              aria-modal="true"
              aria-label={t.header.favourites}
            >
              <div className="cart-head">
                <div className="cart-head-meta">
                  <h2 className="cart-title">{t.header.favourites}</h2>
                  {count > 0 && <span className="cart-head-count tnums">({count})</span>}
                </div>
                <button
                  type="button"
                  className="cart-close"
                  onClick={handleClose}
                  aria-label={t.nav.closeMenu}
                >
                  <CloseIcon size={18} />
                </button>
              </div>

              {savedShoes.length === 0 && !showOrphans ? (
                <div className="cart-empty">
                  <div className="cart-empty-icon" aria-hidden="true">
                    <HeartIcon size={26} />
                  </div>
                  <p className="cart-empty-title">
                    {isAr ? 'قائمة المفضلة فارغة' : 'Your favourites list is empty'}
                  </p>
                  <p className="cart-empty-body">
                    {isAr
                      ? 'اضغط على أيقونة القلب في أي حذاء لحفظه والرجوع إليه هنا بسهولة.'
                      : 'Tap the heart icon on any shoe to save it here for quick access.'}
                  </p>
                  <button type="button" className="btn-pill" onClick={handleClose}>
                    {t.cart.browse}
                  </button>
                </div>
              ) : (
                <ul className="cart-list">
                  {savedShoes.map((shoe) => {
                    const primary = shoe.colours[0];
                    const hasDiscount = Boolean(shoe.oldPriceSar && shoe.oldPriceSar > shoe.priceSar);
                    return (
                      <li key={shoe.id} className="cart-line fav-line">
                        <button
                          type="button"
                          className="cart-line-thumb fav-line-thumb"
                          onClick={() => openShoe(shoe.id)}
                          aria-label={shoe.name[lang]}
                        >
                          <img src={primary.images.side} alt={shoe.name[lang]} loading="lazy" decoding="async" />
                        </button>
                        <div className="cart-line-body">
                          <div className="cart-line-top">
                            <button
                              type="button"
                              className="fav-line-name-btn"
                              onClick={() => openShoe(shoe.id)}
                            >
                              {shoe.name[lang]}
                            </button>
                            <button
                              type="button"
                              className="cart-remove"
                              onClick={() => toggleFavourite(shoe.id)}
                              aria-label={isAr ? 'إزالة من المفضلة' : 'Remove from favourites'}
                              title={isAr ? 'إزالة من المفضلة' : 'Remove from favourites'}
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                          <p className="cart-line-meta">
                            {shoe.typeLabel[lang]} · {shoe.origin[lang]}
                          </p>
                          <div className="cart-line-bottom">
                            <p className="shoe-price-group tnums">
                              <span className="cart-line-price">
                                <bdi>{shoe.priceSar.toLocaleString('en-US')}</bdi>{' '}
                                <bdi>{t.home.currency}</bdi>
                              </span>
                              {hasDiscount && shoe.oldPriceSar && (
                                <span className="shoe-old-price">
                                  <bdi>{shoe.oldPriceSar.toLocaleString('en-US')}</bdi>
                                </span>
                              )}
                            </p>
                            <button
                              type="button"
                              className="btn-text fav-view-btn"
                              onClick={() => openShoe(shoe.id)}
                            >
                              {isAr ? 'عرض الحذاء' : 'View'}
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                  {showOrphans &&
                    orphanedIds.map((id) => (
                      <li key={`orphan-${id}`} className="cart-line fav-line" style={{ opacity: 0.72 }}>
                        <div className="cart-line-body">
                          <div className="cart-line-top">
                            <span className="fav-line-name-btn" dir="ltr">
                              {id}
                            </span>
                            <button
                              type="button"
                              className="cart-remove"
                              onClick={() => toggleFavourite(id)}
                              aria-label={isAr ? 'إزالة من المفضلة' : 'Remove from favourites'}
                              title={isAr ? 'إزالة من المفضلة' : 'Remove from favourites'}
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                          <p className="cart-line-meta">
                            {isAr
                              ? 'غير متوفر حالياً في المتجر — يمكنك إزالته'
                              : 'No longer available — safe to remove'}
                          </p>
                        </div>
                      </li>
                    ))}
                </ul>
              )}
            </aside>
          </>,
          document.body,
        )}
    </>
  );
}
