'use client';

import Link from 'next/link';
import { CmsSitePayload, safeHref } from '@/lib/cms';
import {
  LOCALE_OPTIONS,
  localePath,
  stripLocalePrefix,
} from '@/lib/i18n';
import {
  persistPreferredLocaleCookie,
  useLocale,
} from '@/components/i18n/LocaleProvider';
import { BrandMark } from './BrandMark';

export function SiteFooter({ site }: { site: CmsSitePayload }) {
  const { settings, menus, pages } = site;
  const { locale, t, href } = useLocale();

  // Resolve localized Terms of Service & Privacy Policy bottom links directly from Admin-managed CMS pages / menus
  const legalMenuItems = menus.footer
    .flatMap((m) => m.items)
    .filter(
      (it) =>
        it.href === '/terms' ||
        it.href === '/terms-of-service' ||
        it.href === '/privacy' ||
        it.href === '/privacy-policy',
    );
  const termsMenuMatch = legalMenuItems.find((it) =>
    it.href.startsWith('/terms'),
  );
  const privacyMenuMatch = legalMenuItems.find((it) =>
    it.href.startsWith('/privacy'),
  );
  const termsPageMatch = pages.find(
    (p) => p.slug === 'terms' || p.slug === 'terms-of-service',
  );
  const privacyPageMatch = pages.find(
    (p) => p.slug === 'privacy' || p.slug === 'privacy-policy',
  );
  const bottomLegalLinks = [
    termsPageMatch || termsMenuMatch
      ? {
          href: termsMenuMatch?.href || `/${termsPageMatch?.slug || 'terms'}`,
          label:
            termsPageMatch?.title ||
            termsMenuMatch?.label ||
            'Terms of Service',
        }
      : null,
    privacyPageMatch || privacyMenuMatch
      ? {
          href:
            privacyMenuMatch?.href || `/${privacyPageMatch?.slug || 'privacy'}`,
          label:
            privacyPageMatch?.title ||
            privacyMenuMatch?.label ||
            'Privacy Policy',
        }
      : null,
  ].filter(Boolean) as Array<{ href: string; label: string }>;

  function localizeFooterCol(_code: string, dbLabel: string) {
    return dbLabel || t.nav.footerPlatform;
  }

  function localizeItem(rawHref: string, dbLabel: string) {
    const normalized =
      safeHref(rawHref) === '/medical-tourism'
        ? '/treatment-in-india'
        : safeHref(rawHref);
    const clean = stripLocalePrefix(normalized);
    return {
      path: clean,
      label: (dbLabel || '').replace(
        /Medical Tourism/gi,
        t.nav.treatmentInIndia,
      ),
    };
  }

  return (
    <footer
      className="mt-auto text-white"
      style={{
        background:
          'linear-gradient(180deg, var(--cms-primary-dark) 0%, color-mix(in srgb, var(--cms-primary-dark) 78%, #041320) 100%)',
      }}
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href={href('/')} className="inline-flex items-center gap-2.5">
              <BrandMark
                brandName={settings.brandName}
                logoUrl={settings.logoUrl}
              />
              <span className="text-xl font-bold tracking-tight text-white">
                {settings.brandName}
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
              {settings.footerDescription || t.home.subheadline}
            </p>
            <div className="mt-5 space-y-1.5 text-xs text-white/75">
              {settings.contactEmail ? (
                <p>Email: {settings.contactEmail}</p>
              ) : null}
              {settings.contactPhone ? (
                <p>Phone: {settings.contactPhone}</p>
              ) : null}
              <p>{settings.tagline || t.meta.siteTagline}</p>
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-8">
            {menus.footer.map((column) => (
              <div key={column.code}>
                <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/60">
                  {localizeFooterCol(column.code, column.label)}
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {column.items.map((item) => {
                    const loc = localizeItem(item.href, item.label);
                    return (
                      <li key={item.id}>
                        <Link
                          href={href(loc.path)}
                          target={item.openInNewTab ? '_blank' : undefined}
                          rel={
                            item.openInNewTab
                              ? 'noopener noreferrer'
                              : undefined
                          }
                          className="text-white/85 transition hover:text-white hover:underline"
                        >
                          {loc.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Multilingual SEO Subdirectory Links */}
        <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-white/15 pt-6 text-xs text-white/75">
          <span className="font-semibold text-white/90">
            {t.nav.languageLabel}:
          </span>
          {LOCALE_OPTIONS.map((opt) => (
            <Link
              key={opt.code}
              href={localePath(opt.code, '/')}
              hrefLang={opt.hreflang}
              onClick={() => persistPreferredLocaleCookie(opt.code)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition ${
                opt.code === locale
                  ? 'bg-white/20 font-bold text-white'
                  : 'hover:bg-white/10 hover:text-white'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={opt.flagUrl}
                alt=""
                width={16}
                height={12}
                className="h-3 w-4 shrink-0 rounded-[2px] object-cover"
              />
              <span>{opt.nativeName}</span>
            </Link>
          ))}
        </div>

        <div className="mt-6 flex flex-col justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/75 lg:flex-row lg:items-center">
          <div className="space-y-1">
            {settings.footerCopyright ? (
              <p className="font-medium text-white/85">
                {settings.footerCopyright}
              </p>
            ) : null}
            <p className="text-white/70">{t.nav.emergencyDisclaimer}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0">
            {bottomLegalLinks.map((item) => (
              <Link
                key={item.href}
                href={href(stripLocalePrefix(safeHref(item.href)))}
                className="font-semibold text-white underline-offset-4 transition hover:underline"
              >
                {item.label}
              </Link>
            ))}
            <span className="hidden text-white/35 sm:inline">|</span>
            <span className="font-semibold text-white/85">
              {t.home.trustFree} · {t.home.zeroCommission}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
