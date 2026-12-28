import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../lib/supabase/env';

/**
 * Full Supabase client (Auth + Storage + PostgREST).
 * MUST only be imported from inside src/admin/** so buyers never download it.
 */
let client: SupabaseClient | null = null;

export function getAdminClient(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

export const ADMIN_HINT_KEY = 'khutwa-admin-session';

function setAdminHint(active: boolean): void {
  try {
    if (active) localStorage.setItem(ADMIN_HINT_KEY, '1');
    else localStorage.removeItem(ADMIN_HINT_KEY);
  } catch {
    /* ignore private mode */
  }
}

/** True only if the current authenticated user has a row in `public.admins`. */
export async function checkIsAdmin(): Promise<boolean> {
  const sb = getAdminClient();
  const { data: sessionData } = await sb.auth.getSession();
  if (!sessionData.session) {
    setAdminHint(false);
    return false;
  }
  const { data, error } = await sb
    .from('admins')
    .select('user_id')
    .eq('user_id', sessionData.session.user.id)
    .maybeSingle();
  const ok = !error && Boolean(data);
  setAdminHint(ok);
  return ok;
}

export async function signInAdmin(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  const sb = getAdminClient();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message };
  const allowed = await checkIsAdmin();
  if (!allowed) {
    await sb.auth.signOut();
    setAdminHint(false);
    return { ok: false, error: 'not-admin' };
  }
  setAdminHint(true);
  return { ok: true };
}

export async function signOutAdmin(): Promise<void> {
  setAdminHint(false);
  await getAdminClient().auth.signOut();
}
