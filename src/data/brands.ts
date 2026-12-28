import type { Brand } from './types';

/** Offline/demo fallback mirroring supabase/seed.sql (used when Supabase env is missing). */
export const LOCAL_BRANDS: readonly Brand[] = [
  ['khutwa', 'خطوة', 'KHUTWA', null],
  ['nike', 'نايكي', 'Nike', '/brands/nike.svg'],
  ['adidas', 'أديداس', 'adidas', '/brands/adidas.svg'],
  ['skechers', 'سكيتشرز', 'Skechers', '/brands/skechers.svg'],
  ['puma', 'بوما', 'Puma', '/brands/puma.svg'],
  ['fila', 'فيلا', 'Fila', '/brands/fila.svg'],
  ['cat', 'كات', 'CAT', '/brands/caterpillar.svg'],
  ['bsport', 'B SPORT', 'B SPORT', null],
  ['florina', 'فلورينا', 'FLORINA', null],
  ['clarks', 'كلاركس', 'Clarks', '/brands/clarks.svg'],
  ['redtag', 'ريد تاغ', 'REDTAG', null],
  ['panorama', 'بانوراما', 'PANORAMA', null],
  ['almatrash', 'المطراش', 'ALMATRASH', null],
  ['alqator', 'القاطور', 'ALQATOR', null],
  ['aljamoos', 'الجاموس', 'ALJAMOOS', null],
  ['vento', 'فينتو', 'VENTO', null],
  ['alkadi', 'الكادي', 'ALKADI', null],
].map(([slug, ar, en, logoUrl], idx) => ({
  slug: slug as string,
  name: { ar: ar as string, en: en as string },
  logoUrl: logoUrl as string | null,
  sortOrder: idx * 10,
  isActive: true,
}));

/** House brand — hidden from the brand filter strip (matches the original UI). */
export const HOUSE_BRAND_SLUG = 'khutwa';
