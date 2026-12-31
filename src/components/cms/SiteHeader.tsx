'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { clearSession, getToken } from '@/lib/api';
import { CmsMenuItem, CmsSitePayload, safeHref } from '@/lib/cms';
import {
  LOCALE_OPTIONS,
  SiteLocale,
  getLocaleMeta,
  localePath,
  stripLocalePrefix,
} from '@/lib/i18n';
import {
  persistPreferredLocaleCookie,
  useLocale,
} from '@/components/i18n/LocaleProvider';
import { BrandMark } from './BrandMark';

function instantFallbackNavLabel(
  targetHref: string,
  rawLabel: string,
  nav: ReturnType<typeof useLocale>['t']['nav'],
): string | null {
  const cleanPath = stripLocalePrefix(targetHref);
  switch (cleanPath) {
    case '/':
      return nav.home;
    case '/directory':
      return nav.findCare;
    case '/treatment-in-india':
    case '/care-in-india':
    case '/medical-tourism':
      return nav.treatmentInIndia;
    case '/services':
      return /all/i.test(rawLabel) ? nav.allServices : nav.services;
    case '/roles':
      return nav.communityRoles;
    case '/about':
      return nav.about;
    case '/how-it-works':
      return nav.howItWorks;
    case '/safety':
      return nav.safety;
    case '/faq':
      return nav.faq;
    case '/contact':
      return nav.contact;
    case '/terms':
    case '/terms-of-service':
      return nav.terms;
    case '/privacy':
    case '/privacy-policy':
      return nav.privacy;
    case '/auth/sign-up':
      return nav.joinFree;
    case '/auth/login':
      return nav.signIn;
    default:
      return null;
  }
}

function translateMenuLabel(
  targetHref: string,
  dbLabel: string,
  nav: ReturnType<typeof useLocale>['t']['nav'],
  isSiteLocalized: boolean,
): string {
  const cleaned = (dbLabel || '').trim();
  if (!isSiteLocalized) {
    const mapped = instantFallbackNavLabel(targetHref, cleaned, nav);
    if (mapped) return mapped;
  }
  if (cleaned) {
    return cleaned.replace(/Medical Tourism/gi, nav.treatmentInIndia);
  }
  return instantFallbackNavLabel(targetHref, cleaned, nav) || nav.home;
}

function normalizeNavHref(href: string): string {
  const safe = safeHref(href);
  if (safe === '/medical-tourism') return '/treatment-in-india';
  return safe;
}

function LanguageSwitcherDropdown() {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const currentMeta = getLocaleMeta(locale);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function switchLanguage(nextLocale: SiteLocale) {
    persistPreferredLocaleCookie(nextLocale);
    setOpen(false);
    const qs = searchParams.toString();
    const nextUrl = `${localePath(nextLocale, pathname)}${qs ? `?${qs}` : ''}`;
    router.push(nextUrl);
    router.refresh();
  }

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-label={t.nav.languageLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-white px-2.5 py-1.5 text-xs font-semibold shadow-2xs transition hover:border-[var(--cms-primary)]"
        style={{ borderColor: 'var(--cms-border)' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={currentMeta.flagUrl}
          alt=""
          width={18}
          height={13}
          className="h-[13px] w-[18px] shrink-0 rounded-[2px] border border-slate-200 object-cover"
        />
        <span className="uppercase">{currentMeta.code}</span>
        <span className="hidden xl:inline">· {currentMeta.nativeName}</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label={t.nav.languageLabel}
          className="absolute end-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-2xl border bg-white p-1.5 shadow-xl"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          {LOCALE_OPTIONS.map((opt) => {
            const active = opt.code === locale;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => switchLanguage(opt.code)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-xs font-medium transition ${
                  active
                    ? 'bg-[var(--cms-tint)] font-bold text-[var(--cms-primary-dark)]'
                    : 'hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={opt.flagUrl}
                    alt=""
                    width={18}
                    height={13}
                    className="h-[13px] w-[18px] shrink-0 rounded-[2px] border border-slate-200 object-cover"
                  />
                  <span>{opt.nativeName}</span>
                </span>
                <span
                  className="text-[11px] uppercase"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  /{opt.code}/
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader({ site }: { site: CmsSitePayload }) {
  const pathname = usePathname() || '/';
  const {
    locale,
    t,
    href,
    site: contextSite,
    isSiteLocalized,
  } = useLocale();
  const activeSite = contextSite ?? site;
  const [signedIn, setSignedIn] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    setSignedIn(Boolean(getToken()));
    setMobileOpen(false);
    setOpenDropdown(null);
  }, [pathname]);

  const { settings } = activeSite;
  const headerItems: CmsMenuItem[] = activeSite.menus.header;

  const cleanCurrent = stripLocalePrefix(pathname);
  function isActive(targetHref: string) {
    const cleanTarget = stripLocalePrefix(normalizeNavHref(targetHref));
    if (cleanTarget === '/') return cleanCurrent === '/';
    return (
      cleanCurrent === cleanTarget ||
      cleanCurrent.startsWith(`${cleanTarget}/`)
    );
  }

  return (
    <>
      {settings.announcementEnabled ? (
        <div
          className="px-4 py-2 text-center text-xs font-medium tracking-wide text-white"
          style={{ backgroundColor: 'var(--cms-primary-dark)' }}
        >
          <Link
            href={href(settings.announcementHref || '/auth/sign-up')}
            className="inline-flex items-center gap-1.5 hover:underline"
          >
            <span>{t.meta.announcement}</span>
            <span aria-hidden="true">{t.meta.dir === 'rtl' ? '←' : '→'}</span>
          </Link>
        </div>
      ) : null}

      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          borderColor: 'var(--cms-border)',
          backgroundColor:
            'color-mix(in srgb, var(--cms-surface) 93%, transparent)',
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link
            href={href('/')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
          >
            <BrandMark
              brandName={settings.brandName}
              logoUrl={settings.logoUrl}
            />
            <div className="leading-tight">
              <span
                className="block text-lg font-bold tracking-tight"
                style={{ color: 'var(--cms-primary-dark)' }}
              >
                {settings.brandName}
              </span>
              <span
                className="hidden text-[11px] xl:block"
                style={{ color: 'var(--cms-muted)' }}
              >
                {t.meta.siteTagline}
              </span>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-0.5 lg:flex"
            aria-label="Primary navigation"
          >
            {headerItems.map((item) => (
              <DesktopMenuItem
                key={item.id}
                item={item}
                active={isActive(item.href)}
                isOpen={openDropdown === item.id}
                onOpen={() => setOpenDropdown(item.id)}
                onClose={() => setOpenDropdown(null)}
              />
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 whitespace-nowrap lg:flex">
            <Suspense fallback={null}>
              <LanguageSwitcherDropdown />
            </Suspense>

            {signedIn ? (
              <>
                <Link
                  href={href('/dashboard')}
                  className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition hover:bg-[var(--cms-bg)] xl:px-3 xl:text-sm"
                >
                  {t.nav.dashboard}
                </Link>
                <Link
                  href={href('/dashboard/profile')}
                  className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition hover:bg-[var(--cms-bg)] xl:px-3 xl:text-sm"
                >
                  {t.nav.profile}
                </Link>
                <button
                  type="button"
                  className="whitespace-nowrap px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 xl:px-4 xl:py-2 xl:text-sm"
                  style={{
                    backgroundColor: 'var(--cms-primary)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                  onClick={() => {
                    clearSession();
                    window.location.href = `/${locale}`;
                  }}
                >
                  {t.nav.signOut}
                </button>
              </>
            ) : (
              <>
                <Link
                  href={href('/auth/login')}
                  className="whitespace-nowrap px-3 py-1.5 text-xs font-semibold transition hover:opacity-80 xl:text-sm"
                  style={{ color: 'var(--cms-primary-dark)' }}
                >
                  {t.nav.signIn}
                </Link>
                <Link
                  href={href('/auth/sign-up')}
                  className="whitespace-nowrap px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95 xl:px-5 xl:text-sm"
                  style={{
                    backgroundColor: 'var(--cms-primary)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                >
                  {t.nav.joinFree}
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <Suspense fallback={null}>
              <LanguageSwitcherDropdown />
            </Suspense>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{ borderColor: 'var(--cms-border)' }}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                {mobileOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <div
            className="border-t bg-white px-4 py-4 shadow-lg lg:hidden"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {headerItems.map((item) => {
                const targetHref = normalizeNavHref(item.href);
                const label = translateMenuLabel(
                  targetHref,
                  item.label,
                  t.nav,
                  isSiteLocalized,
                );
                return (
                  <div key={item.id}>
                    <Link
                      href={href(targetHref)}
                      target={item.openInNewTab ? '_blank' : undefined}
                      rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                      className={`block rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive(targetHref)
                          ? 'bg-[var(--cms-tint)] text-[var(--cms-primary-dark)]'
                          : ''
                      }`}
                    >
                      {label}
                    </Link>
                    {item.children.length ? (
                      <div
                        className="ms-4 mt-0.5 flex flex-col gap-0.5 border-s ps-3"
                        style={{ borderColor: 'var(--cms-border)' }}
                      >
                        {item.children.map((child) => {
                          const childHref = normalizeNavHref(child.href);
                          return (
                            <Link
                              key={child.id}
                              href={href(childHref)}
                              target={child.openInNewTab ? '_blank' : undefined}
                              rel={
                                child.openInNewTab
                                  ? 'noopener noreferrer'
                                  : undefined
                              }
                              className="rounded-lg px-2 py-2 text-sm"
                              style={{ color: 'var(--cms-muted)' }}
                            >
                              {translateMenuLabel(
                                childHref,
                                child.label,
                                t.nav,
                                isSiteLocalized,
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </nav>

            <div
              className="mt-4 flex flex-col gap-2 border-t pt-4"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              {signedIn ? (
                <>
                  <Link
                    href={href('/dashboard')}
                    className="rounded-xl border px-4 py-2.5 text-center text-sm font-medium"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    {t.nav.dashboard}
                  </Link>
                  <Link
                    href={href('/dashboard/profile')}
                    className="rounded-xl border px-4 py-2.5 text-center text-sm font-medium"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    {t.nav.profile}
                  </Link>
                  <button
                    type="button"
                    className="px-4 py-2.5 text-sm font-semibold text-white"
                    style={{
                      backgroundColor: 'var(--cms-primary)',
                      borderRadius: 'var(--cms-btn-radius)',
                    }}
                    onClick={() => {
                      clearSession();
                      window.location.href = `/${locale}`;
                    }}
                  >
                    {t.nav.signOut}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href={href('/auth/login')}
                    className="rounded-xl border px-4 py-2.5 text-center text-sm font-medium"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    {t.nav.signIn}
                  </Link>
                  <Link
                    href={href('/auth/sign-up')}
                    className="px-4 py-2.5 text-center text-sm font-semibold text-white"
                    style={{
                      backgroundColor: 'var(--cms-primary)',
                      borderRadius: 'var(--cms-btn-radius)',
                    }}
                  >
                    {t.nav.joinFree}
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}

function DesktopMenuItem({
  item,
  active,
  isOpen,
  onOpen,
  onClose,
}: {
  item: CmsMenuItem;
  active: boolean;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const { t, href, isSiteLocalized } = useLocale();
  const hasChildren = item.children.length > 0;
  const targetHref = normalizeNavHref(item.href);
  const label = translateMenuLabel(
    targetHref,
    item.label,
    t.nav,
    isSiteLocalized,
  );

  return (
    <div
      className="relative"
      onMouseEnter={hasChildren ? onOpen : undefined}
      onMouseLeave={hasChildren ? onClose : undefined}
      onFocus={hasChildren ? onOpen : undefined}
      onBlur={
        hasChildren
          ? (event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              ) {
                onClose();
              }
            }
          : undefined
      }
      onKeyDown={
        hasChildren
          ? (event) => {
              if (event.key === 'Escape') onClose();
            }
          : undefined
      }
    >
      <Link
        href={href(targetHref)}
        target={item.openInNewTab ? '_blank' : undefined}
        rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
        aria-haspopup={hasChildren ? 'menu' : undefined}
        aria-expanded={hasChildren ? isOpen : undefined}
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition xl:px-3 xl:py-2 xl:text-sm ${
          active
            ? 'bg-[var(--cms-tint)] text-[var(--cms-primary-dark)]'
            : 'hover:bg-[var(--cms-bg)]'
        }`}
      >
        <span>{label}</span>
        {hasChildren ? (
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        ) : null}
      </Link>

      {hasChildren && isOpen ? (
        <div className="absolute start-0 top-full z-50 w-56 pt-2">
          <div
            className="overflow-hidden rounded-2xl border bg-white p-1.5 shadow-xl"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            {item.children.map((child) => {
              const childHref = normalizeNavHref(child.href);
              return (
                <Link
                  key={child.id}
                  href={href(childHref)}
                  target={child.openInNewTab ? '_blank' : undefined}
                  rel={child.openInNewTab ? 'noopener noreferrer' : undefined}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-medium transition hover:bg-[var(--cms-tint)] hover:text-[var(--cms-primary-dark)]"
                >
                  {translateMenuLabel(
                    childHref,
                    child.label,
                    t.nav,
                    isSiteLocalized,
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
