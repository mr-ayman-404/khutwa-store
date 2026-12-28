import type {
  Brand,
  DetailedSpecs,
  ExtraOption,
  ShoeCategory,
  ShoeColour,
  ShoeFit,
  ShoeGender,
  ShoeProduct,
  ShoeSizeOption,
} from '../../data/types';
import { toThumb } from '../image';

/* ---------------- Row shapes (subset of the SQL schema) ---------------- */

export interface BrandRow {
  slug: string;
  name_ar: string;
  name_en: string;
  logo_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface CardColour {
  id: string;
  hex: string;
  name_ar: string;
  name_en: string;
  sku: string;
  thumb: string;
}

export type ColourImages = Partial<Record<'side' | 'front' | 'right' | 'top' | 'sole' | 'rear', string>>;

export interface ColourRow {
  id: string;
  product_id?: string;
  name_ar: string;
  name_en: string;
  hex: string;
  sku: string;
  position: number;
  images: ColourImages;
}

export interface ProductRow {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  brand: string;
  category: string;
  gender: string;
  fit: string;
  type_label_ar: string;
  type_label_en: string;
  price_sar: number | string;
  old_price_sar: number | string | null;
  is_new: boolean;
  featured: boolean;
  rating: number | string;
  review_count: number;
  sizes: ShoeSizeOption[] | null;
  search_tags: string[] | null;
  card: { colours?: CardColour[] } | null;
  // Detail-only columns
  is_published?: boolean;
  sort_order?: number;
  origin_ar?: string;
  origin_en?: string;
  material_ar?: string;
  material_en?: string;
  description_ar?: string;
  description_en?: string;
  highlights?: string[] | null;
  detailed_specs?: DetailedSpecs | null;
  extra_options?: ExtraOption[] | null;
  product_colours?: ColourRow[];
}

/** Minimal columns for catalog cards, filters and search (no descriptions/specs). */
export const CATALOG_COLUMNS =
  'id,slug,name_ar,name_en,brand,category,gender,fit,type_label_ar,type_label_en,price_sar,old_price_sar,is_new,featured,rating,review_count,sizes,search_tags,card';

export const DETAIL_COLUMNS = `${CATALOG_COLUMNS},is_published,sort_order,origin_ar,origin_en,material_ar,material_en,description_ar,description_en,highlights,detailed_specs,extra_options,product_colours(id,name_ar,name_en,hex,sku,position,images)`;

export const BRAND_COLUMNS = 'slug,name_ar,name_en,logo_url,sort_order,is_active';

/* ---------------- Mappers ---------------- */

export function brandFromRow(row: BrandRow): Brand {
  return {
    slug: row.slug,
    name: { ar: row.name_ar, en: row.name_en },
    logoUrl: row.logo_url,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  };
}

function colourFromCard(c: CardColour): ShoeColour {
  return {
    id: c.id,
    name: { ar: c.name_ar, en: c.name_en || c.name_ar },
    hex: c.hex,
    sku: c.sku,
    images: { side: c.thumb, angle: c.thumb },
  };
}

function colourFromRow(c: ColourRow): ShoeColour {
  const img = c.images ?? {};
  const side = img.side ?? '';
  return {
    id: c.id,
    name: { ar: c.name_ar, en: c.name_en || c.name_ar },
    hex: c.hex,
    sku: c.sku,
    images: {
      side,
      angle: img.front || side,
      ...(img.front ? { front: img.front } : {}),
      ...(img.right ? { right: img.right } : {}),
      ...(img.top ? { top: img.top } : {}),
      ...(img.sole ? { sole: img.sole } : {}),
      ...(img.rear ? { rear: img.rear } : {}),
    },
  };
}

const num = (v: number | string | null | undefined): number => Number(v ?? 0) || 0;

export function productFromRow(row: ProductRow): ShoeProduct {
  const hasDetail = Array.isArray(row.product_colours);
  const colours = hasDetail
    ? [...row.product_colours!].sort((a, b) => a.position - b.position).map(colourFromRow)
    : (row.card?.colours ?? []).map(colourFromCard);
  const oldPrice = row.old_price_sar == null ? undefined : num(row.old_price_sar);
  const price = num(row.price_sar);

  return {
    id: row.slug,
    dbId: row.id,
    detailLoaded: hasDetail,
    isPublished: row.is_published,
    category: row.category as ShoeCategory,
    brand: row.brand,
    gender: row.gender as ShoeGender,
    fit: row.fit as ShoeFit,
    featured: row.featured,
    isNew: row.is_new,
    oldPriceSar: oldPrice && oldPrice > price ? oldPrice : undefined,
    priceSar: price,
    rating: num(row.rating),
    reviewCount: row.review_count,
    name: { ar: row.name_ar, en: row.name_en || row.name_ar },
    typeLabel: { ar: row.type_label_ar, en: row.type_label_en },
    origin: { ar: row.origin_ar ?? '', en: row.origin_en ?? '' },
    material: { ar: row.material_ar ?? '', en: row.material_en ?? '' },
    description: { ar: row.description_ar ?? '', en: row.description_en ?? '' },
    colours,
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    searchTags: row.search_tags ?? [],
    ...(row.highlights?.length ? { highlights: row.highlights } : {}),
    ...(row.detailed_specs && Object.keys(row.detailed_specs).length ? { detailedSpecs: row.detailed_specs } : {}),
    ...(row.extra_options?.length ? { extraOptions: row.extra_options } : {}),
  };
}

/** Thumb for the card when a full-size Supabase URL is given (used by local demo data too). */
export { toThumb };
