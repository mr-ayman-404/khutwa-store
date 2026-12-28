import type { Brand, ShoeProduct } from '../data/types';
import {
  BRAND_COLUMNS,
  DETAIL_COLUMNS,
  brandFromRow,
  productFromRow,
  type BrandRow,
  type ColourImages,
  type ProductRow,
} from '../lib/api/mappers';
import { clearCatalogCache } from '../lib/api/catalog';
import { PRODUCT_IMAGES_BUCKET } from '../lib/supabase/env';
import { getAdminClient } from './auth';

function encodeWebp(file: File, maxDim: number, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image'));
    };
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas unavailable'));
      // Preserve original alpha channel untouched (no white fill, no flood-fill).
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('WebP export failed'))),
        'image/webp',
        quality,
      );
    };
    img.src = url;
  });
}

/**
 * Converts an image to WebP in two immutable-cached sizes:
 * `<base>.480.webp` (catalog card) and `<base>.1200.webp` (product detail).
 * Returns the 1200w public URL; `card.thumb` and `srcSet` derive the 480w URL.
 */
export async function uploadProductImage(file: File, scope = 'uploads'): Promise<string> {
  const sb = getAdminClient();
  const [thumb, full] = await Promise.all([
    encodeWebp(file, 480, 0.78),
    encodeWebp(file, 1200, 0.82),
  ]);
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const base = `products/${scope}/${stamp}`;
  const opts = { contentType: 'image/webp', cacheControl: '31536000', upsert: false };

  const [thumbRes, fullRes] = await Promise.all([
    sb.storage.from(PRODUCT_IMAGES_BUCKET).upload(`${base}.480.webp`, thumb, opts),
    sb.storage.from(PRODUCT_IMAGES_BUCKET).upload(`${base}.1200.webp`, full, opts),
  ]);
  if (thumbRes.error) throw thumbRes.error;
  if (fullRes.error) throw fullRes.error;

  return sb.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(`${base}.1200.webp`).data.publicUrl;
}

/* ---------------- Products ---------------- */

export async function listAdminProducts(): Promise<ShoeProduct[]> {
  const { data, error } = await getAdminClient()
    .from('products')
    .select(DETAIL_COLUMNS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as unknown as ProductRow[]).map(productFromRow);
}

export async function saveAdminProduct(shoe: ShoeProduct, isEdit: boolean): Promise<ShoeProduct> {
  const sb = getAdminClient();
  const payload = {
    slug: shoe.id,
    name_ar: shoe.name.ar,
    name_en: shoe.name.en,
    brand: shoe.brand,
    category: shoe.category,
    gender: shoe.gender,
    fit: shoe.fit,
    type_label_ar: shoe.typeLabel.ar,
    type_label_en: shoe.typeLabel.en,
    origin_ar: shoe.origin.ar,
    origin_en: shoe.origin.en,
    material_ar: shoe.material.ar,
    material_en: shoe.material.en,
    description_ar: shoe.description.ar,
    description_en: shoe.description.en,
    price_sar: shoe.priceSar,
    old_price_sar: shoe.oldPriceSar ?? null,
    is_new: Boolean(shoe.isNew),
    featured: Boolean(shoe.featured),
    is_published: shoe.isPublished ?? true,
    rating: shoe.rating,
    review_count: shoe.reviewCount,
    sizes: shoe.sizes,
    highlights: shoe.highlights ?? [],
    detailed_specs: shoe.detailedSpecs ?? {},
    extra_options: shoe.extraOptions ?? [],
    search_tags: shoe.searchTags,
  };

  const productRes =
    isEdit && shoe.dbId
      ? await sb.from('products').update(payload).eq('id', shoe.dbId).select('id').single()
      : await sb.from('products').upsert(payload, { onConflict: 'slug' }).select('id').single();
  if (productRes.error) throw productRes.error;
  const productId = productRes.data.id as string;

  // Replace colours so order/additions/deletions stay exact; DB trigger rebuilds `card`.
  const delRes = await sb.from('product_colours').delete().eq('product_id', productId);
  if (delRes.error) throw delRes.error;

  const colourRows = shoe.colours.map((c, idx) => {
    const images: ColourImages = {
      side: c.images.side,
      ...(c.images.front ? { front: c.images.front } : {}),
      ...(c.images.right ? { right: c.images.right } : {}),
      ...(c.images.top ? { top: c.images.top } : {}),
      ...(c.images.sole ? { sole: c.images.sole } : {}),
      ...(c.images.rear ? { rear: c.images.rear } : {}),
    };
    return {
      product_id: productId,
      name_ar: c.name.ar,
      name_en: c.name.en,
      hex: /^#[0-9A-Fa-f]{6}$/.test(c.hex) ? c.hex : '#B87333',
      sku: c.sku,
      position: idx,
      images,
    };
  });
  if (colourRows.length) {
    const insRes = await sb.from('product_colours').insert(colourRows);
    if (insRes.error) throw insRes.error;
  }

  clearCatalogCache();
  const full = await sb.from('products').select(DETAIL_COLUMNS).eq('id', productId).single();
  if (full.error) throw full.error;
  return productFromRow(full.data as unknown as ProductRow);
}

export async function deleteAdminProduct(dbId: string): Promise<void> {
  const { error } = await getAdminClient().from('products').delete().eq('id', dbId);
  if (error) throw error;
  clearCatalogCache();
}

/* ---------------- Brands ---------------- */

export async function listAdminBrands(): Promise<Brand[]> {
  const { data, error } = await getAdminClient()
    .from('brands')
    .select(BRAND_COLUMNS)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data as unknown as BrandRow[]).map(brandFromRow);
}

export async function upsertAdminBrand(brand: {
  slug: string;
  nameAr: string;
  nameEn: string;
  logoUrl?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}): Promise<void> {
  const { error } = await getAdminClient()
    .from('brands')
    .upsert(
      {
        slug: brand.slug.trim().toLowerCase(),
        name_ar: brand.nameAr.trim(),
        name_en: brand.nameEn.trim(),
        logo_url: brand.logoUrl?.trim() || null,
        sort_order: brand.sortOrder ?? 100,
        is_active: brand.isActive ?? true,
      },
      { onConflict: 'slug' },
    );
  if (error) throw error;
  clearCatalogCache();
}

/* ---------------- Categories ---------------- */

export interface AdminCategoryItem {
  slug: string;
  name: { ar: string; en: string };
  sortOrder: number;
  isActive: boolean;
}

export async function listAdminCategories(): Promise<AdminCategoryItem[]> {
  const { data, error } = await getAdminClient()
    .from('categories')
    .select('slug,name_ar,name_en,sort_order,is_active')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    slug: row.slug as string,
    name: { ar: row.name_ar as string, en: (row.name_en as string) || (row.name_ar as string) },
    sortOrder: Number(row.sort_order ?? 100),
    isActive: Boolean(row.is_active),
  }));
}

export async function upsertAdminCategory(cat: {
  slug: string;
  nameAr: string;
  nameEn: string;
  sortOrder?: number;
  isActive?: boolean;
}): Promise<void> {
  const { error } = await getAdminClient()
    .from('categories')
    .upsert(
      {
        slug: cat.slug.trim().toLowerCase(),
        name_ar: cat.nameAr.trim(),
        name_en: cat.nameEn.trim(),
        sort_order: cat.sortOrder ?? 100,
        is_active: cat.isActive ?? true,
      },
      { onConflict: 'slug' },
    );
  if (error) throw error;
  clearCatalogCache();
}
