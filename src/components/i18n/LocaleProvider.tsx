'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { PUBLIC_API_URL } from '@/lib/cms';
import {
  DEFAULT_LOCALE,
  LocaleDictionary,
  SiteLocale,
  getDictionary,
  getLocaleMeta,
  isSupportedLocale,
  localePath,
} from '@/lib/i18n';

function deepMergeDict<T>(base: T, override: unknown): T {
  if (!override || typeof override !== 'object' || Array.isArray(override)) {
    return base;
  }
  const result: Record<string, unknown> = {
    ...(base as Record<string, unknown>),
  };
  for (const [k, v] of Object.entries(override as Record<string, unknown>)) {
    if (v === undefined || v === null) continue;
    const prev = result[k];
    if (
      prev &&
      typeof prev === 'object' &&
      !Array.isArray(prev) &&
      typeof v === 'object' &&
      !Array.isArray(v)
    ) {
      result[k] = deepMergeDict(prev, v);
    } else {
      result[k] = v;
    }
  }
  return result as T;
}

type LocaleContextValue = {
  locale: SiteLocale;
  dir: 'ltr' | 'rtl';
  t: LocaleDictionary;
  href: (path: string) => string;
  serverSuggestedLocale: SiteLocale | null;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  dir: 'ltr',
  t: getDictionary(DEFAULT_LOCALE),
  href: (path: string) => localePath(DEFAULT_LOCALE, path),
  serverSuggestedLocale: null,
});

export function LocaleProvider({
  initialLocale,
  serverSuggestedLocale,
  initialDbUi,
  children,
}: {
  initialLocale: SiteLocale;
  serverSuggestedLocale: SiteLocale | null;
  initialDbUi?: Record<string, unknown> | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || '/';
  const firstSegment = pathname.split('/')[1];
  const activeLocale = isSupportedLocale(firstSegment)
    ? firstSegment
    : initialLocale;

  const [dbOverridesByLocale, setDbOverridesByLocale] = useState<
    Partial<Record<SiteLocale, Record<string, unknown>>>
  >(() =>
    initialDbUi ? { [initialLocale]: initialDbUi } : {},
  );

  useEffect(() => {
    const meta = getLocaleMeta(activeLocale);
    document.documentElement.lang = meta.htmlLang;
    document.documentElement.dir = meta.dir;
  }, [activeLocale]);

  useEffect(() => {
    if (dbOverridesByLocale[activeLocale]) return;
    let cancelled = false;
    fetch(
      `${PUBLIC_API_URL}/cms/ui?lang=${encodeURIComponent(activeLocale)}`,
      { headers: { 'x-pc-locale': activeLocale } },
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { dictionary?: Record<string, unknown> | null } | null) => {
        if (!cancelled && json?.dictionary) {
          setDbOverridesByLocale((prev) => ({
            ...prev,
            [activeLocale]: json.dictionary as Record<string, unknown>,
          }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeLocale, dbOverridesByLocale]);

  const value = useMemo<LocaleContextValue>(() => {
    const meta = getLocaleMeta(activeLocale);
    const baseDict = getDictionary(activeLocale);
    const dbDict = dbOverridesByLocale[activeLocale];
    return {
      locale: activeLocale,
      dir: meta.dir,
      t: dbDict ? deepMergeDict(baseDict, dbDict) : baseDict,
      href: (path: string) => localePath(activeLocale, path),
      serverSuggestedLocale,
    };
  }, [activeLocale, dbOverridesByLocale, serverSuggestedLocale]);

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function persistPreferredLocaleCookie(locale: SiteLocale) {
  if (typeof document === 'undefined') return;
  document.cookie = `pc_locale=${locale}; path=/; max-age=31536000; SameSite=Lax`;
}
