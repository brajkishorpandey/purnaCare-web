'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  const router = useRouter();
  const {
    locale,
    t,
    href,
    site: contextSite,
    isSiteLocalized,
  } = useLocale();
  const activeSite = contextSite ?? site;
  const { settings, menus, pages } = activeSite;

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
          label: isSiteLocalized
            ? termsPageMatch?.title || termsMenuMatch?.label || t.nav.terms
            : t.nav.terms,
        }
      : null,
    privacyPageMatch || privacyMenuMatch
      ? {
          href:
            privacyMenuMatch?.href || `/${privacyPageMatch?.slug || 'privacy'}`,
          label: isSiteLocalized
            ? privacyPageMatch?.title ||
              privacyMenuMatch?.label ||
              t.nav.privacy
            : t.nav.privacy,
        }
      : null,
  ].filter(Boolean) as Array<{ href: string; label: string }>;

  function localizeFooterCol(code: string, dbLabel: string) {
    if (!isSiteLocalized) {
      if (/care|service|treatment/i.test(code)) return t.nav.footerCare;
      if (/trust|access|account|legal/i.test(code)) return t.nav.footerTrust;
      return t.nav.footerPlatform;
    }
    return dbLabel || t.nav.footerPlatform;
  }

  function localizeItem(rawHref: string, dbLabel: string) {
    const normalized =
      safeHref(rawHref) === '/medical-tourism'
        ? '/treatment-in-india'
        : safeHref(rawHref);
    const clean = stripLocalePrefix(normalized);
    if (!isSiteLocalized) {
      const instantMap: Record<string, string> = {
        '/': t.nav.home,
        '/directory': t.nav.findCare,
        '/treatment-in-india': t.nav.treatmentInIndia,
        '/care-in-india': t.nav.treatmentInIndia,
        '/services': /all/i.test(dbLabel) ? t.nav.allServices : t.nav.services,
        '/roles': t.nav.communityRoles,
        '/about': t.nav.about,
        '/how-it-works': t.nav.howItWorks,
        '/safety': t.nav.safety,
        '/faq': t.nav.faq,
        '/contact': t.nav.contact,
        '/terms': t.nav.terms,
        '/terms-of-service': t.nav.terms,
        '/privacy': t.nav.privacy,
        '/privacy-policy': t.nav.privacy,
        '/auth/sign-up': t.nav.joinFree,
        '/auth/login': t.nav.signIn,
      };
      if (instantMap[clean]) {
        return { path: clean, label: instantMap[clean] };
      }
    }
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
              {(isSiteLocalized ? settings.footerDescription : null) ||
                t.home.subheadline}
            </p>
            <div className="mt-5 space-y-1.5 text-xs text-white/75">
              {settings.contactEmail ? (
                <p>Email: {settings.contactEmail}</p>
              ) : null}
              {settings.contactPhone ? (
                <p>Phone: {settings.contactPhone}</p>
              ) : null}
              <p>
                {(isSiteLocalized ? settings.tagline : null) ||
                  t.meta.siteTagline}
              </p>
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
              onClick={() => {
                persistPreferredLocaleCookie(opt.code);
                router.refresh();
              }}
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
            {isSiteLocalized && settings.footerCopyright ? (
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
            <Link
              href={href('/credits')}
              className="font-semibold text-white/90 underline-offset-4 transition hover:text-white hover:underline"
            >
              Data &amp; Image Credits (ODbL)
            </Link>
            <span className="hidden text-white/35 sm:inline">|</span>
            <span className="font-semibold text-white/85">
              {t.home.trustFree} · {t.home.zeroCommission}
            </span>
          </div>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-white/60">
          Geographic hierarchy data © Countries States Cities Database (ODbL v1.0). Hospital names and logos remain trademarks of their respective owners; unclaimed listings are informational public references. Grievance Officer (IT Rules 2021 / DPDP Act 2023): grievance@purnacare.org · 24h acknowledgment / 15-day resolution.
        </p>
      </div>
    </footer>
  );
}
