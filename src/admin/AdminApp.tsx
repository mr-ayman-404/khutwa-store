import { useEffect, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabase/env';
import { AddProduct } from '../pages/AddProduct';
import { AdminLogin } from './AdminLogin';
import { checkIsAdmin, signOutAdmin } from './auth';

interface AdminAppProps {
  section: 'login' | 'products';
  onNavigate: (section: 'login' | 'products') => void;
  onExit: () => void;
  onOpenIdentity: () => void;
}

/**
 * Lazy-loaded admin shell (AdminGuard + Login + AddProduct).
 * Security is enforced by Supabase RLS; this guard only controls the UI.
 */
export default function AdminApp({ section, onNavigate, onExit, onOpenIdentity }: AdminAppProps) {
  const [auth, setAuth] = useState<'checking' | 'ok' | 'no'>(() =>
    isSupabaseConfigured ? 'checking' : 'ok',
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    checkIsAdmin()
      .then((allowed) => {
        if (!alive) return;
        setAuth(allowed ? 'ok' : 'no');
        if (!allowed && section !== 'login') onNavigate('login');
      })
      .catch(() => {
        if (!alive) return;
        setAuth('no');
        if (section !== 'login') onNavigate('login');
      });
    return () => {
      alive = false;
    };
  }, [section, onNavigate]);

  if (auth === 'checking') {
    return <div className="page" aria-busy="true" style={{ minHeight: '60vh' }} />;
  }

  if (isSupabaseConfigured && (section === 'login' || auth !== 'ok')) {
    return (
      <AdminLogin
        onSuccess={() => {
          setAuth('ok');
          onNavigate('products');
        }}
        onExit={onExit}
        onOpenIdentity={onOpenIdentity}
      />
    );
  }

  const handleSignOut = async () => {
    await signOutAdmin();
    setAuth('no');
    onExit();
  };

  return (
    <AddProduct
      onBack={onExit}
      onOpenIdentity={onOpenIdentity}
      onSignOut={isSupabaseConfigured ? handleSignOut : undefined}
    />
  );
}
