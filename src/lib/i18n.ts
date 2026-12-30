import en from '@/locales/en.json';
import cn from '@/locales/cn.json';
import fr from '@/locales/fr.json';
import de from '@/locales/de.json';
import es from '@/locales/es.json';
import nl from '@/locales/nl.json';
import ar from '@/locales/ar.json';
import hi from '@/locales/hi.json';
import sv from '@/locales/sv.json';

export const SUPPORTED_LOCALES = [
  'en',
  'cn',
  'fr',
  'de',
  'es',
  'nl',
  'ar',
  'hi',
  'sv',
] as const;

export type SiteLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: SiteLocale = 'en';

export type LocaleDictionary = typeof en;

const DICTIONARIES: Record<SiteLocale, LocaleDictionary> = {
  en,
  cn,
  fr,
  de,
  es,
  nl,
  ar,
  hi,
  sv,
};

export const LOCALE_OPTIONS: Array<{
  code: SiteLocale;
  nativeName: string;
  englishName: string;
  htmlLang: string;
  hreflang: string;
  dir: 'ltr' | 'rtl';
  flag: string;
  countryIso2: string;
  flagUrl: string;
  countryHint: string;
}> = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    htmlLang: 'en',
    hreflang: 'en',
    dir: 'ltr',
    flag: '🇬🇧',
    countryIso2: 'GB',
    flagUrl: '/images/flags/gb.svg',
    countryHint: 'an English-speaking region',
  },
  {
    code: 'cn',
    nativeName: '简体中文',
    englishName: 'Chinese',
    htmlLang: 'zh-CN',
    hreflang: 'zh-CN',
    dir: 'ltr',
    flag: '🇨🇳',
    countryIso2: 'CN',
    flagUrl: '/images/flags/cn.svg',
    countryHint: 'China',
  },
  {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    htmlLang: 'fr',
    hreflang: 'fr',
    dir: 'ltr',
    flag: '🇫🇷',
    countryIso2: 'FR',
    flagUrl: '/images/flags/fr.svg',
    countryHint: 'France',
  },
  {
    code: 'de',
    nativeName: 'Deutsch',
    englishName: 'German',
    htmlLang: 'de',
    hreflang: 'de',
    dir: 'ltr',
    flag: '🇩🇪',
    countryIso2: 'DE',
    flagUrl: '/images/flags/de.svg',
    countryHint: 'Germany',
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    htmlLang: 'es',
    hreflang: 'es',
    dir: 'ltr',
    flag: '🇪🇸',
    countryIso2: 'ES',
    flagUrl: '/images/flags/es.svg',
    countryHint: 'Spain / Latin America',
  },
  {
    code: 'nl',
    nativeName: 'Nederlands',
    englishName: 'Dutch',
    htmlLang: 'nl',
    hreflang: 'nl',
    dir: 'ltr',
    flag: '🇳🇱',
    countryIso2: 'NL',
    flagUrl: '/images/flags/nl.svg',
    countryHint: 'the Netherlands',
  },
  {
    code: 'ar',
    nativeName: 'العربية',
    englishName: 'Arabic',
    htmlLang: 'ar',
    hreflang: 'ar',
    dir: 'rtl',
    flag: '🇸🇦',
    countryIso2: 'SA',
    flagUrl: '/images/flags/sa.svg',
    countryHint: 'an Arabic-speaking region',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    htmlLang: 'hi',
    hreflang: 'hi',
    dir: 'ltr',
    flag: '🇮🇳',
    countryIso2: 'IN',
    flagUrl: '/images/flags/in.svg',
    countryHint: 'India',
  },
  {
    code: 'sv',
    nativeName: 'Svenska',
    englishName: 'Swedish',
    htmlLang: 'sv',
    hreflang: 'sv',
    dir: 'ltr',
    flag: '🇸🇪',
    countryIso2: 'SE',
    flagUrl: '/images/flags/se.svg',
    countryHint: 'Sweden',
  },
];

export function isSupportedLocale(val?: string | null): val is SiteLocale {
  return Boolean(
    val && (SUPPORTED_LOCALES as readonly string[]).includes(val),
  );
}

export function resolveLocale(val?: string | null): SiteLocale {
  if (!val) return DEFAULT_LOCALE;
  const lower = val.trim().toLowerCase();
  if (lower === 'cn' || lower.startsWith('zh')) return 'cn';
  for (const loc of SUPPORTED_LOCALES) {
    if (lower === loc || lower.startsWith(`${loc}-`)) return loc;
  }
  return DEFAULT_LOCALE;
}

export function getDictionary(locale: SiteLocale): LocaleDictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.en;
}

export function getLocaleMeta(locale: SiteLocale) {
  return (
    LOCALE_OPTIONS.find((item) => item.code === locale) ?? LOCALE_OPTIONS[0]
  );
}

/**
 * Parses an HTTP Accept-Language header or navigator.languages list and returns
 * the highest-priority supported SiteLocale (if any).
 */
export function matchAcceptLanguage(
  acceptLanguage?: string | null,
): SiteLocale | null {
  if (!acceptLanguage) return null;
  const parts = acceptLanguage
    .split(',')
    .map((segment) => {
      const [tagPart, qPart] = segment.trim().split(';q=');
      const q = qPart ? Number.parseFloat(qPart) : 1;
      return { tag: (tagPart || '').trim().toLowerCase(), q: Number.isNaN(q) ? 0 : q };
    })
    .filter((item) => item.tag.length > 0)
    .sort((a, b) => b.q - a.q);

  for (const item of parts) {
    if (item.tag === 'cn' || item.tag.startsWith('zh')) return 'cn';
    for (const loc of SUPPORTED_LOCALES) {
      if (item.tag === loc || item.tag.startsWith(`${loc}-`)) {
        return loc;
      }
    }
  }
  return null;
}

/**
 * Builds a locale-prefixed internal path (e.g. `localePath('cn', '/directory/New%20Delhi')`
 * -> `'/cn/directory/New%20Delhi'`), stripping any previous locale prefix first.
 */
export function stripLocalePrefix(pathname: string): string {
  if (!pathname || !pathname.startsWith('/')) return '/';
  const segments = pathname.split('/');
  const first = segments[1];
  if (isSupportedLocale(first)) {
    const rest = `/${segments.slice(2).join('/')}`;
    return rest === '/' ? '/' : rest.replace(/\/+$/, '') || '/';
  }
  return pathname;
}

export function localePath(locale: SiteLocale, href: string): string {
  if (!href) return `/${locale}`;
  if (
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:') ||
    href.startsWith('#')
  ) {
    return href;
  }
  const [pathAndHash, queryString] = href.split('?');
  const [rawPath, hashPart] = (pathAndHash || '/').split('#');
  const cleanSubpath = stripLocalePrefix(rawPath.startsWith('/') ? rawPath : `/${rawPath}`);
  const base =
    cleanSubpath === '/' ? `/${locale}` : `/${locale}${cleanSubpath}`;
  const withQuery = queryString ? `${base}?${queryString}` : base;
  return hashPart ? `${withQuery}#${hashPart}` : withQuery;
}

/**
 * Builds Next.js Metadata `alternates` (`canonical` + all 9 `hreflang` URLs + `x-default`)
 * for clean international SEO indexing.
 */
export function buildHreflangAlternates(
  activeLocale: SiteLocale,
  subpath = '/',
) {
  const siteOrigin = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ).replace(/\/$/, '');
  const clean = stripLocalePrefix(subpath);
  const suffix = clean === '/' ? '/' : clean;

  const languages: Record<string, string> = {};
  for (const opt of LOCALE_OPTIONS) {
    languages[opt.hreflang] = `${siteOrigin}/${opt.code}${suffix === '/' ? '/' : suffix}`;
  }
  languages['x-default'] = `${siteOrigin}/en${suffix === '/' ? '/' : suffix}`;

  return {
    canonical: `${siteOrigin}/${activeLocale}${suffix === '/' ? '/' : suffix}`,
    languages,
  };
}
