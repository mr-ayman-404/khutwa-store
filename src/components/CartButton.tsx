import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCart } from '../contexts/CartContext';
import { useProducts } from '../contexts/ProductsContext';
import type { ShoeColour, ShoeProduct } from '../data/types';
import { useLang } from '../i18n/LangContext';
import { buildWhatsAppCartUrl } from '../lib/whatsapp';
import { CloseIcon, MinusIcon, PlusIcon, ShoppingBagIcon, TrashIcon, WhatsAppIcon } from './Icons';

/**
 * KHUTWA bag button (v7): header counter badge + slide-out bag drawer.
 * Checkout happens through WhatsApp using the single configured store number.
 */

interface ResolvedCartLine {
  shoe: ShoeProduct;
  colour: ShoeColour;
  sizeEu: number;
  qty: number;
}

export function CartButton() {
  const { products: SHOES, status: catalogStatus } = useProducts();
  const { items, setQty, removeItem } = useCart();
  const { lang, t } = useLang();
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

  const { lines, orphanedItems } = useMemo(() => {
    const resolved: ResolvedCartLine[] = [];
    const orphaned: typeof items[number][] = [];
    for (const it of items) {
      const shoe = SHOES.find((s) => s.id === it.shoeId);
      if (!shoe) {
        orphaned.push(it);
        continue;
      }
      const colour = shoe.colours.find((c) => c.id === it.colourId) ?? shoe.colours[0];
      if (!colour) {
        orphaned.push(it);
        continue;
      }
      resolved.push({ shoe, colour, sizeEu: it.sizeEu, qty: it.qty });
    }
    return { lines: resolved, orphanedItems: orphaned };
  }, [items, SHOES]);

  // Unified counter: matches only items present in the live catalog
  const count = useMemo(() => lines.reduce((sum, l) => sum + l.qty, 0), [lines]);
  const showOrphans = catalogStatus === 'ready' && orphanedItems.length > 0;

  const subtotalSar = lines.reduce((sum, line) => sum + line.shoe.priceSar * line.qty, 0);
  const formattedSubtotal = subtotalSar.toLocaleString('en-US');
  const cartUrl = useMemo(() => buildWhatsAppCartUrl(lang, lines), [lang, lines]);

  return (
    <>
      <button
        type="button"
        className={`cart-btn${count > 0 ? ' has-items' : ''}`}
        onClick={() => setOpen(true)}
        aria-label={t.header.cartCount(count)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={t.cart.title}
      >
        <ShoppingBagIcon size={18} />
        {count > 0 && (
          <span className="cart-badge tnums" aria-hidden="true">
            {count}
          </span>
        )}
      </button>

      {(open || closing) &&
        createPortal(
          <>
            <div className={`cart-drawer-overlay${closing ? ' is-closing' : ''}`} onClick={handleClose} aria-hidden="true" />
            <aside className={`cart-drawer${closing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-label={t.cart.title}>
              <div className="cart-head">
                <div className="cart-head-meta">
                  <h2 className="cart-title">{t.cart.title}</h2>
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

              {lines.length === 0 && !showOrphans ? (
                <div className="cart-empty">
                  <div className="cart-empty-icon" aria-hidden="true">
                    <ShoppingBagIcon size={28} />
                  </div>
                  <p className="cart-empty-title">{t.cart.empty}</p>
                  <p className="cart-empty-body">{t.cart.emptyBody}</p>
                  <button type="button" className="btn-pill" onClick={handleClose}>
                    {t.cart.browse}
                  </button>
                </div>
              ) : (
                <>
                  <ul className="cart-list">
                    {lines.map((line) => {
                      const price = (line.shoe.priceSar * line.qty).toLocaleString('en-US');
                      return (
                        <li
                          key={`${line.shoe.id}-${line.colour.id}-${line.sizeEu}`}
                          className="cart-line"
                        >
                          <div className="cart-line-thumb">
                            <img src={line.colour.images.side} alt={line.shoe.name[lang]} loading="lazy" decoding="async" />
                          </div>
                          <div className="cart-line-body">
                            <div className="cart-line-top">
                              <p className="cart-line-name">{line.shoe.name[lang]}</p>
                              <button
                                type="button"
                                className="cart-remove"
                                onClick={() => removeItem(line.shoe.id, line.colour.id, line.sizeEu)}
                                aria-label={t.cart.remove}
                                title={t.cart.remove}
                              >
                                <TrashIcon size={14} />
                              </button>
                            </div>
                            <p className="cart-line-meta tnums">
                              {line.colour.name[lang]} · {t.cart.sizeLabel} {line.sizeEu} EU
                            </p>
                            <div className="cart-line-bottom">
                              <div className="cart-line-qty">
                                <button
                                  type="button"
                                  className="cart-qty-btn"
                                  onClick={() => setQty(line.shoe.id, line.colour.id, line.sizeEu, line.qty - 1)}
                                  aria-label={t.cart.decreaseQty}
                                >
                                  <MinusIcon size={12} />
                                </button>
                                <span className="cart-qty-val tnums">{line.qty}</span>
                                <button
                                  type="button"
                                  className="cart-qty-btn"
                                  onClick={() => setQty(line.shoe.id, line.colour.id, line.sizeEu, line.qty + 1)}
                                  aria-label={t.cart.increaseQty}
                                >
                                  <PlusIcon size={12} />
                                </button>
                              </div>
                              <p className="cart-line-price tnums">
                                <bdi>{price}</bdi> <bdi>{t.home.currency}</bdi>
                              </p>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                    {showOrphans &&
                      orphanedItems.map((it) => (
                        <li
                          key={`orphan-${it.shoeId}-${it.colourId}-${it.sizeEu}`}
                          className="cart-line"
                          style={{ opacity: 0.72 }}
                        >
                          <div className="cart-line-body">
                            <div className="cart-line-top">
                              <p className="cart-line-name" dir="ltr">
                                {it.shoeId}
                              </p>
                              <button
                                type="button"
                                className="cart-remove"
                                onClick={() => removeItem(it.shoeId, it.colourId, it.sizeEu)}
                                aria-label={t.cart.remove}
                                title={t.cart.remove}
                              >
                                <TrashIcon size={14} />
                              </button>
                            </div>
                            <p className="cart-line-meta">
                              {lang === 'ar'
                                ? 'غير متوفر حالياً في المتجر — يمكنك إزالته'
                                : 'No longer available — safe to remove'}
                            </p>
                          </div>
                        </li>
                      ))}
                  </ul>
                  {lines.length > 0 && (
                  <div className="cart-footer">
                    <div className="cart-subtotal-row">
                      <span>{t.cart.subtotal}</span>
                      <strong className="cart-subtotal tnums">
                        <bdi>{formattedSubtotal}</bdi> <bdi>{t.home.currency}</bdi>
                      </strong>
                    </div>
                    <a
                      href={cartUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary cart-checkout-btn"
                    >
                      <WhatsAppIcon size={17} />
                      <span>{t.cart.checkout}</span>
                    </a>
                  </div>
                  )}
                </>
              )}
            </aside>
          </>,
          document.body,
        )}
    </>
  );
}
