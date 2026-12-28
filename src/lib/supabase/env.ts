/**
 * Supabase public configuration (Vite env, safe to ship: anon key + RLS).
 * When missing, the store falls back to the bundled demo catalog (read-only).
 */
export const SUPABASE_URL: string = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
export const SUPABASE_ANON_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured: boolean = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const PRODUCT_IMAGES_BUCKET = 'product-images';
