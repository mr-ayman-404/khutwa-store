import { useState, type FormEvent } from 'react';
import { Logo } from '../brand/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useLang } from '../i18n/LangContext';
import { signInAdmin } from './auth';
import '../styles/add-product.css';

interface AdminLoginProps {
  onSuccess: () => void;
  onExit: () => void;
  onOpenIdentity: () => void;
}

export function AdminLogin({ onSuccess, onExit }: AdminLoginProps) {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await signInAdmin(email.trim(), password);
      if (res.ok) {
        onSuccess();
      } else {
        setError(
          res.error === 'not-admin'
            ? isAr
              ? 'هذا الحساب ليس لديه صلاحية مدير المتجر.'
              : 'This account does not have store admin access.'
            : isAr
              ? 'بيانات الدخول غير صحيحة.'
              : 'Invalid email or password.',
        );
      }
    } catch {
      setError(isAr ? 'تعذّر الاتصال بالخادم.' : 'Could not reach the server.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ap-login-page">
      <div className="ap-login-top">
        <button type="button" className="ap-btn-secondary ap-btn-sm" onClick={onExit}>
          <span>{isAr ? 'العودة للمتجر' : 'Back to store'}</span>
        </button>
        <ThemeToggle />
      </div>

      <main className="ap-login-card" aria-labelledby="admin-login-title">
        <div className="ap-login-brand">
          <Logo variant="mark" height={34} decorative />
        </div>

        <div className="ap-login-head">
          <h1 id="admin-login-title" className="ap-login-title">
            {isAr ? 'تسجيل الدخول' : 'Sign in'}
          </h1>
          <p className="ap-login-sub">
            {isAr ? 'لوحة إدارة متجر خطوة' : 'Khutwa store console'}
          </p>
        </div>

        <form className="ap-login-form" onSubmit={handleSubmit}>
          <label className="ap-field">
            <span className="ap-label">{isAr ? 'البريد الإلكتروني' : 'Email'}</span>
            <input
              className="ap-input ap-login-input"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder="admin@khutwa.sa"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="ap-field">
            <span className="ap-label">{isAr ? 'كلمة المرور' : 'Password'}</span>
            <div className="ap-login-pass-wrap">
              <input
                className="ap-input ap-login-input"
                type={showPass ? 'text' : 'password'}
                dir="ltr"
                autoComplete="current-password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="ap-login-eye"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? (isAr ? 'إخفاء كلمة المرور' : 'Hide password') : (isAr ? 'إظهار كلمة المرور' : 'Show password')}
              >
                {showPass ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                    <line x1="2" x2="22" y1="2" y2="22" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </label>

          {error && (
            <p className="ap-msg is-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="ap-btn-primary ap-login-submit" disabled={busy}>
            {busy ? (isAr ? 'جارٍ الدخول…' : 'Signing in…') : isAr ? 'دخول' : 'Sign in'}
          </button>
        </form>
      </main>
    </div>
  );
}
