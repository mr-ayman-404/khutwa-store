/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Store WhatsApp number (international, digits only) — see src/config/store.ts */
  readonly VITE_WHATSAPP_NUMBER?: string;
  /** Supabase project URL (public) */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase anon/publishable key (public; enforced by RLS) */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
