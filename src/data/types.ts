import type { Lang } from '../i18n/dictionary';

/** Category slug — built-in categories plus custom rows from `categories` table. */
export type ShoeCategory = string;

export interface Category {
  slug: string;
  name: LocalizedText;
  sortOrder: number;
  isActive: boolean;
}

/** Brand slug — data-driven from the `brands` table (no hard-coded list). */
export type ShoeBrand = string;

export interface Brand {
  slug: string;
  name: LocalizedText;
  logoUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export type ShoeGender = 'men' | 'women' | 'unisex' | 'kids';

export type ShoeFit = 'small' | 'true' | 'large';

export type LocalizedText = Record<Lang, string>;

export interface ShoeColour {
  id: string;
  name: LocalizedText;
  hex: string;
  sku: string;
  /** Primary studio shot and optional real multi-angle studio photos */
  images: {
    side: string;
    angle: string;
    front?: string;
    right?: string;
    top?: string;
    sole?: string;
    rear?: string;
  };
}

export interface ShoeSizeOption {
  eu: number;
  available: boolean;
}

export interface ExtraOption {
  title: string;
  values: string[];
}

export interface DetailedSpecs {
  outerMaterial?: string;
  soleMaterial?: string;
  closureType?: string;
  specialFeatures?: string;
  waterResistance?: string;
  cushioningLevel?: string;
}

export interface ShoeProduct {
  /** Public id used in URLs, cart and favourites (the product slug). */
  id: string;
  /** Database uuid (Supabase rows only). */
  dbId?: string;
  isPublished?: boolean;
  /** false while only the lean catalog card payload is loaded. */
  detailLoaded?: boolean;
  extraOptions?: ExtraOption[];
  highlights?: string[];
  detailedSpecs?: DetailedSpecs;
  category: ShoeCategory;
  /** v7 brand & catalog metadata */
  brand: ShoeBrand;
  gender: ShoeGender;
  /** Editorial grid emphasis: featured shoes span wider on large screens */
  featured?: boolean;
  isNew?: boolean;
  /** Optional original price for Special Offers strikethrough */
  oldPriceSar?: number;
  rating: number;
  reviewCount: number;
  fit: ShoeFit;
  name: LocalizedText;
  typeLabel: LocalizedText;
  origin: LocalizedText;
  material: LocalizedText;
  description: LocalizedText;
  priceSar: number;
  colours: ShoeColour[];
  sizes: ShoeSizeOption[];
  /** Search keywords across both languages for instant filtering */
  searchTags: string[];
}
