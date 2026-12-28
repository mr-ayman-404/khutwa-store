import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { dictionary } from './dictionary';
import type { Dictionary, Lang } from './dictionary';

interface LangContextValue {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  t: Dictionary;
  setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangContextValue | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('ar');
  const dir: 'rtl' | 'ltr' = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.title = lang === 'ar'
      ? 'خطوة | KHUTWA — دار أحذية فاخرة'
      : 'KHUTWA | خطوة — Luxury Footwear House';
  }, [lang, dir]);

  const value = useMemo<LangContextValue>(
    () => ({ lang, dir, t: dictionary[lang], setLang }),
    [lang, dir],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside <LangProvider>');
  return ctx;
}
