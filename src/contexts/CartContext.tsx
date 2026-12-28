import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ShoeProduct } from '../data/types';

/**
 * KHUTWA shopping bag (v7) — guest checkout via WhatsApp.
 *
 * The MVP has no backend, so the bag is client-side only and persists in
 * `localStorage` under `khutwa-cart`. A line item is the full combination
 * (model · colour · EU size) so the same shoe in two colours counts twice.
 */

const STORAGE_KEY = 'khutwa-cart';

export interface CartItem {
  shoeId: string;
  colourId: string;
  sizeEu: number;
  qty: number;
}

export interface CartContextValue {
  items: readonly CartItem[];
  /** Total number of units — the header badge counter. */
  count: number;
  addItem: (shoe: ShoeProduct, colourId: string, sizeEu: number) => void;
  setQty: (shoeId: string, colourId: string, sizeEu: number, qty: number) => void;
  removeItem: (shoeId: string, colourId: string, sizeEu: number) => void;
  clear: () => void;
}

const sameLine = (a: CartItem, shoeId: string, colourId: string, sizeEu: number): boolean =>
  a.shoeId === shoeId && a.colourId === colourId && a.sizeEu === sizeEu;

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (it): it is CartItem =>
        typeof it?.shoeId === 'string'
        && typeof it?.colourId === 'string'
        && typeof it?.sizeEu === 'number'
        && typeof it?.qty === 'number'
        && it.qty > 0,
    );
  } catch {
    return [];
  }
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* private mode — keep the bag for the session only */
    }
  }, [items]);

  const addItem = useCallback((shoe: ShoeProduct, colourId: string, sizeEu: number) => {
    setItems((prev) => {
      const idx = prev.findIndex((it) => sameLine(it, shoe.id, colourId, sizeEu));
      if (idx === -1) {
        return [...prev, { shoeId: shoe.id, colourId, sizeEu, qty: 1 }];
      }
      const next = [...prev];
      next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
      return next;
    });
  }, []);

  const setQty = useCallback((shoeId: string, colourId: string, sizeEu: number, qty: number) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((it) => !sameLine(it, shoeId, colourId, sizeEu))
        : prev.map((it) => (sameLine(it, shoeId, colourId, sizeEu) ? { ...it, qty } : it)),
    );
  }, []);

  const removeItem = useCallback((shoeId: string, colourId: string, sizeEu: number) => {
    setItems((prev) => prev.filter((it) => !sameLine(it, shoeId, colourId, sizeEu)));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = useMemo(() => items.reduce((sum, it) => sum + it.qty, 0), [items]);

  const value = useMemo<CartContextValue>(
    () => ({ items, count, addItem, setQty, removeItem, clear }),
    [items, count, addItem, setQty, removeItem, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
