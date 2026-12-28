import type { Brand, Category, ShoeProduct } from '../../data/types';
import { getRestClient } from '../supabase/rest';
import {
  BRAND_COLUMNS,
  CATALOG_COLUMNS,
  DETAIL_COLUMNS,
  brandFromRow,
  productFromRow,
  type BrandRow,
  type ProductRow,
} from './mappers';

const CACHE_KEY = 'khutwa-catalog-v1';

export interface CatalogSnapshot {
  products: ShoeProduct[];
  brands: Brand[];
  categories?: Category[];
}

/** Session cache → instant paint on reload, then revalidated in the background. */
export function readCatalogCache(): CatalogSnapshot | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as CatalogSnapshot) : null;
  } catch {
    return null;
  }
}

function writeCatalogCache(snapshot: CatalogSnapshot): void {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    /* quota — ignore */
  }
}

export function clearCatalogCache(): void {
  try {
    sessionStorage.removeItem(CACHE_KEY);
  } catch {
    /* ignore */
  }
}

/** Parallel queries: lean product cards + active brands + optional categories table. */
export async function fetchCatalog(): Promise<CatalogSnapshot> {
  const db = getRestClient();
  const [productsRes, brandsRes, catsRes] = await Promise.all([
    db
      .from('products')
      .select(CATALOG_COLUMNS)
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
    db.from('brands').select(BRAND_COLUMNS).eq('is_active', true).order('sort_order', { ascending: true }),
    db
      .from('categories')
      .select('slug,name_ar,name_en,sort_order,is_active')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
  ]);
  if (productsRes.error) throw productsRes.error;
  if (brandsRes.error) throw brandsRes.error;

  // Categories table is optional until migration 20261226000001_categories.sql is run.
  const categories: Category[] =
    !catsRes.error && Array.isArray(catsRes.data)
      ? catsRes.data.map((r: Record<string, unknown>) => ({
          slug: String(r.slug ?? ''),
          name: {
            ar: String(r.name_ar ?? ''),
            en: String(r.name_en ?? r.name_ar ?? ''),
          },
          sortOrder: Number(r.sort_order ?? 100),
          isActive: Boolean(r.is_active ?? true),
        }))
      : [];

  const snapshot: CatalogSnapshot = {
    products: (productsRes.data as unknown as ProductRow[]).map(productFromRow),
    brands: (brandsRes.data as unknown as BrandRow[]).map(brandFromRow),
    categories,
  };
  writeCatalogCache(snapshot);
  return snapshot;
}

/** Full product (descriptions, specs, all colour angles) by slug — one request. */
export async function fetchProductDetail(slug: string): Promise<ShoeProduct | null> {
  const { data, error } = await getRestClient()
    .from('products')
    .select(DETAIL_COLUMNS)
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data ? productFromRow(data as unknown as ProductRow) : null;
}
