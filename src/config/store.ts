/**
 * Store-wide configuration (single source of truth — no backend in the MVP).
 *
 * TODO (before going live): replace the placeholder below with the store's
 * real WhatsApp number in international format, digits only (country code
 * first, no '+', no spaces) — e.g. 9665XXXXXXXX for a Saudi number.
 * It can also be supplied without touching code via a `.env` file:
 *   VITE_WHATSAPP_NUMBER=9665XXXXXXXX
 */
const FALLBACK_WHATSAPP_NUMBER = '966500000000'; // placeholder — must be replaced

export const WHATSAPP_NUMBER: string = (
  import.meta.env.VITE_WHATSAPP_NUMBER ?? FALLBACK_WHATSAPP_NUMBER
).replace(/\D/g, '');
