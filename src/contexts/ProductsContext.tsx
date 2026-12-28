import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { LOCAL_BRANDS } from '../data/brands';
import type { Brand, Category, ShoeProduct } from '../data/types';
import type { Lang } from '../i18n/dictionary';
import { isSupabaseConfigured } from '../lib/supabase/env';

export const DEFAULT_CATEGORIES: readonly Category[] = [
  { slug: 'eastern', name: { ar: 'شرقي وزبيري', en: 'Eastern & Sharqi' }, sortOrder: 10, isActive: true },
  { slug: 'sandals', name: { ar: 'صنادل', en: 'Sandals' }, sortOrder: 20, isActive: true },
  { slug: 'formal', name: { ar: 'رسمي', en: 'Formal' }, sortOrder: 30, isActive: true },
  { slug: 'school', name: { ar: 'مدرسي', en: 'School' }, sortOrder: 40, isActive: true },
  { slug: 'casual', name: { ar: 'كاجوال', en: 'Casual' }, sortOrder: 50, isActive: true },
  { slug: 'sport', name: { ar: 'رياضي', en: 'Sport' }, sortOrder: 60, isActive: true },
  { slug: 'medical', name: { ar: 'طبي', en: 'Medical' }, sortOrder: 70, isActive: true },
  { slug: 'boots', name: { ar: 'بوط عسكري', en: 'Boots' }, sortOrder: 80, isActive: true },
];

const CUSTOM_CATS_KEY = 'khutwa-custom-categories-v1';

function readLocalCustomCategories(): Category[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalCustomCategory(cat: Category): void {
  try {
    const next = [...readLocalCustomCategories().filter((c) => c.slug !== cat.slug), cat];
    localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

function mergeCategories(remote: readonly Category[], products: readonly ShoeProduct[]): Category[] {
  const map = new Map<string, Category>();
  for (const c of DEFAULT_CATEGORIES) map.set(c.slug, c);
  for (const c of readLocalCustomCategories()) map.set(c.slug, c);
  for (const c of remote) if (c.slug) map.set(c.slug, c);
  for (const p of products) {
    if (p.category && !map.has(p.category) && !/^(shoe|cat)-\d+$/.test(p.category)) {
      map.set(p.category, {
        slug: p.category,
        name: { ar: p.category, en: p.category },
        sortOrder: 500,
        isActive: true,
      });
    }
  }
  return [...map.values()].sort((a, b) => a.sortOrder - b.sortOrder);
}

type Status = 'loading' | 'ready' | 'error';

interface ProductsContextValue {
  /** Published catalog (lean card payload in Supabase mode). */
  products: readonly ShoeProduct[];
  /** Active brands ordered by sort_order. */
  brands: readonly Brand[];
  /** Active categories (built-in + Supabase + custom). */
  categories: readonly Category[];
  status: Status;
  /** Display name for a brand slug (falls back to the slug). */
  brandName: (slug: string, lang: Lang) => string;
  /** Display name for a category slug (falls back to the slug). */
  categoryName: (slug: string, lang: Lang) => string;
  /** Catalog entry or cached full detail for a slug (sync). */
  getProduct: (slug: string) => ShoeProduct | undefined;
  /** Full product with descriptions/specs/all angles (cached). */
  loadProductDetail: (slug: string) => Promise<ShoeProduct | null>;
  /** Warm the detail cache (hover / touch on a card). */
  prefetchProduct: (slug: string) => void;
  /** Re-fetch the catalog (after admin edits). */
  refresh: () => Promise<void>;
}

const ProductsContext = createContext<ProductsContextValue | null>(null);

async function loadLocalCatalog(): Promise<{ products: ShoeProduct[]; brands: Brand[] }> {
  // Demo catalog is code-split: never shipped in the main bundle.
  const { SHOES } = await import('../data/shoes');
  return {
    products: SHOES.map((s) => ({ ...s, detailLoaded: true })),
    brands: [...LOCAL_BRANDS],
  };
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<ShoeProduct[]>([]);
  const [brands, setBrands] = useState<Brand[]>(() => (isSupabaseConfigured ? [] : [...LOCAL_BRANDS]));
  const [remoteCategories, setRemoteCategories] = useState<Category[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const detailCache = useRef(new Map<string, ShoeProduct>());
  const inflight = useRef(new Map<string, Promise<ShoeProduct | null>>());

  const refresh = useCallback(async () => {
    try {
      if (!isSupabaseConfigured) {
        const local = await loadLocalCatalog();
        setProducts(local.products);
        setBrands(local.brands);
        for (const p of local.products) detailCache.current.set(p.id, p);
      } else {
        const { fetchCatalog } = await import('../lib/api/catalog');
        const snap = await fetchCatalog();
        detailCache.current.clear();
        setProducts(snap.products);
        setBrands(snap.brands);
        if (snap.categories?.length) setRemoteCategories(snap.categories);
      }
      setStatus('ready');
    } catch (err) {
      console.error('[catalog] load failed', err);
      setStatus((prev) => (prev === 'ready' ? prev : 'error'));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (isSupabaseConfigured) {
      // Stale-while-revalidate from the session cache for an instant first paint.
      void import('../lib/api/catalog').then(({ readCatalogCache }) => {
        const cached = readCatalogCache();
        if (cached && !cancelled) {
          setProducts(cached.products);
          setBrands(cached.brands);
          if (cached.categories?.length) setRemoteCategories(cached.categories);
          setStatus('ready');
        }
      });
    }
    void refresh();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const categories = useMemo(
    () => mergeCategories(remoteCategories, products),
    [remoteCategories, products],
  );
  const bySlug = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const brandsBySlug = useMemo(() => new Map(brands.map((b) => [b.slug, b])), [brands]);
  const catsBySlug = useMemo(() => new Map(categories.map((c) => [c.slug, c])), [categories]);

  const brandName = useCallback(
    (slug: string, lang: Lang) => brandsBySlug.get(slug)?.name[lang] ?? slug,
    [brandsBySlug],
  );

  const categoryName = useCallback(
    (slug: string, lang: Lang) => {
      if (slug === 'all') return lang === 'ar' ? 'الكل' : 'All';
      return catsBySlug.get(slug)?.name[lang] ?? slug;
    },
    [catsBySlug],
  );

  const getProduct = useCallback(
    (slug: string) => detailCache.current.get(slug) ?? bySlug.get(slug),
    [bySlug],
  );

  const loadProductDetail = useCallback(async (slug: string): Promise<ShoeProduct | null> => {
    const cached = detailCache.current.get(slug);
    if (cached?.detailLoaded) return cached;
    if (!isSupabaseConfigured) {
      const local = await loadLocalCatalog();
      return local.products.find((p) => p.id === slug) ?? null;
    }
    const pending = inflight.current.get(slug);
    if (pending) return pending;
    const request = import('../lib/api/catalog')
      .then(({ fetchProductDetail }) => fetchProductDetail(slug))
      .then((full) => {
        if (full) detailCache.current.set(slug, full);
        return full;
      })
      .finally(() => inflight.current.delete(slug));
    inflight.current.set(slug, request);
    return request;
  }, []);

  const prefetchProduct = useCallback(
    (slug: string) => {
      void loadProductDetail(slug).catch(() => undefined);
    },
    [loadProductDetail],
  );

  const value = useMemo<ProductsContextValue>(
    () => ({ products, brands, categories, status, brandName, categoryName, getProduct, loadProductDetail, prefetchProduct, refresh }),
    [products, brands, categories, status, brandName, categoryName, getProduct, loadProductDetail, prefetchProduct, refresh],
  );

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts(): ProductsContextValue {
  const ctx = useContext(ProductsContext);
  if (!ctx) {
    throw new Error('useProducts must be used inside ProductsProvider');
  }
  return ctx;
}
