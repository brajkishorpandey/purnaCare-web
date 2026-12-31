'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import {
  SiteLocale,
  getLocaleMeta,
  isSupportedLocale,
  localePath,
  matchAcceptLanguage,
} from '@/lib/i18n';
import {
  persistPreferredLocaleCookie,
  useLocale,
} from '@/components/i18n/LocaleProvider';

const TIMEZONE_LOCALE_HINTS: Array<[RegExp, SiteLocale]> = [
  [/^Asia\/(Shanghai|Chongqing|Harbin|Urumqi|Hong_Kong|Macau)$/i, 'cn'],
  [/^Europe\/Paris$/i, 'fr'],
  [/^Europe\/(Berlin|Vienna|Zurich)$/i, 'de'],
  [/^(Europe\/Madrid|America\/(Mexico_City|Bogota|Lima|Santiago|Buenos_Aires))$/i, 'es'],
  [/^Europe\/Amsterdam$/i, 'nl'],
  [/^Asia\/(Riyadh|Dubai|Qatar|Kuwait|Baghdad)|Africa\/Cairo$/i, 'ar'],
  [/^Europe\/Stockholm$/i, 'sv'],
];

function LanguageSuggestionBannerInner() {
  const router = useRouter();
  const { locale, serverSuggestedLocale } = useLocale();
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const [suggested, setSuggested] = useState<SiteLocale | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem('pc_lang_banner_dismissed') === '1') {
      const forced = searchParams.get('suggest_lang');
      if (!forced) {
        setDismissed(true);
        return;
      }
    }

    // 1. Deterministic query parameter override (e.g. ?suggest_lang=cn) for quick testing
    const queryHint = searchParams.get('suggest_lang');
    if (isSupportedLocale(queryHint) && queryHint !== locale) {
      setSuggested(queryHint);
      setDismissed(false);
      return;
    }

    // 2. Browser navigator.languages / Accept-Language header
    const browserLangs =
      typeof navigator !== 'undefined' && navigator.languages?.length
        ? navigator.languages.join(',')
        : typeof navigator !== 'undefined'
          ? navigator.language
          : '';
    const detected =
      matchAcceptLanguage(browserLangs) ?? serverSuggestedLocale ?? null;

    if (detected && detected !== locale) {
      setSuggested(detected);
      return;
    }

    // 3. Non-intrusive timezone hint if browser Accept-Language matched default English
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      for (const [pattern, loc] of TIMEZONE_LOCALE_HINTS) {
        if (pattern.test(tz) && loc !== locale) {
          setSuggested(loc);
          return;
        }
      }
    } catch {
      // Ignore timezone lookup failure
    }

    setSuggested(null);
  }, [locale, searchParams, serverSuggestedLocale]);

  if (!suggested || suggested === locale || dismissed) {
    return null;
  }

  const targetMeta = getLocaleMeta(suggested);
  const currentMeta = getLocaleMeta(locale);

  // Preserve current subpath & query params (stripping ?suggest_lang helper if present)
  const nextParams = new URLSearchParams(searchParams.toString());
  nextParams.delete('suggest_lang');
  const qs = nextParams.toString();
  const targetHref = `${localePath(suggested, pathname)}${qs ? `?${qs}` : ''}`;

  const promptText =
    suggested === 'cn'
      ? `It looks like you're in China. Switch to Chinese (${targetMeta.nativeName})?`
      : `It looks like you're in ${targetMeta.countryHint}. Switch to ${targetMeta.englishName} (${targetMeta.nativeName})?`;

  return (
    <div
      role="region"
      aria-label="Language suggestion"
      className="border-b px-4 py-2.5 text-xs sm:text-sm"
      style={{
        backgroundColor: '#EFF6FF',
        borderColor: 'var(--cms-border)',
        color: 'var(--cms-ink)',
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-medium">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={targetMeta.flagUrl}
            alt=""
            width={20}
            height={15}
            className="h-[15px] w-5 shrink-0 rounded-[2px] border border-slate-200 object-cover"
          />
          <span>{promptText}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={targetHref}
            onClick={() => {
              persistPreferredLocaleCookie(suggested);
              router.refresh();
            }}
            className="rounded-full px-3.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
            style={{ backgroundColor: 'var(--cms-primary)' }}
          >
            Yes, switch to {targetMeta.englishName} ({targetMeta.nativeName})
          </Link>
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem('pc_lang_banner_dismissed', '1');
              setDismissed(true);
            }}
            className="rounded-full border bg-white px-3 py-1 text-xs font-medium transition hover:bg-slate-50"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            Stay in {currentMeta.englishName} ✕
          </button>
        </div>
      </div>
    </div>
  );
}

export function LanguageSuggestionBanner() {
  return (
    <Suspense fallback={null}>
      <LanguageSuggestionBannerInner />
    </Suspense>
  );
}
