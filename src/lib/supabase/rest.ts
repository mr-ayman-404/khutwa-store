import { PostgrestClient } from '@supabase/postgrest-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './env';

/**
 * Lightweight read-only REST client for buyers.
 * Uses only @supabase/postgrest-js — the full supabase-js (Auth/Storage)
 * is loaded lazily inside the admin chunk.
 */
let client: PostgrestClient | null = null;

export function getRestClient(): PostgrestClient {
  if (!client) {
    const headers: Record<string, string> = {
      apikey: SUPABASE_ANON_KEY,
    };
    // Legacy JWT anon keys (eyJ...) also go in Authorization; new sb_publishable_ keys only use apikey.
    if (!SUPABASE_ANON_KEY.startsWith('sb_publishable_')) {
      headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
    }
    client = new PostgrestClient(`${SUPABASE_URL}/rest/v1`, { headers });
  }
  return client;
}
