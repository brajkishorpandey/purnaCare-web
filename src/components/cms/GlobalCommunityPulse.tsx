'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { CommunityPulsePayload, PublicRole } from '@/lib/cms';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { buildDirectorySeoPath } from '@/lib/directorySeo';
import { SiteLocale, getDictionary, localePath } from '@/lib/i18n';
import {
  isCampusPhotoSrc,
  resolveProfileImageSrc,
} from '@/lib/profileImage';

const HUB_COUNTRY_ISO2: Record<string, string> = {
  India: 'in',
  Singapore: 'sg',
  UAE: 'ae',
  'United Arab Emirates': 'ae',
  Thailand: 'th',
  'United Kingdom': 'gb',
  UK: 'gb',
  Germany: 'de',
  'United States': 'us',
  USA: 'us',
  Turkey: 'tr',
  China: 'cn',
  France: 'fr',
  Spain: 'es',
  Netherlands: 'nl',
  Sweden: 'se',
  'Saudi Arabia': 'sa',
};

function hubFlagSrc(country: string, rawFlag?: string | null): string | null {
  if (rawFlag && rawFlag.startsWith('/')) return rawFlag;
  const iso = HUB_COUNTRY_ISO2[country];
  return iso ? `/images/flags/${iso}.svg` : null;
}

export function GlobalCommunityPulse({
  pulse,
  roles,
  locale = 'en',
}: {
  pulse: CommunityPulsePayload | null;
  roles: PublicRole[];
  locale?: SiteLocale;
}) {
  const router = useRouter();
  const ctx = useLocale();
  const dict = ctx.locale === locale ? ctx.t : getDictionary(locale);
  const [selectedRole, setSelectedRole] = useState('');
  const [searchText, setSearchText] = useState('');

  const popularSearches: Array<{
    label: string;
    query?: string;
    role?: string;
  }> = [
    {
      label: dict.home.chipCardiology,
      query: dict.home.chipCardiologyQuery,
    },
    {
      label: dict.home.chipOrthopedicsKnee,
      query: dict.home.chipOrthopedicsKneeQuery,
    },
    {
      label: dict.home.chipNewDelhi,
      query: dict.home.chipNewDelhiQuery,
    },
    {
      label: dict.home.chipBengaluru,
      query: dict.home.chipBengaluruQuery,
    },
    {
      label: dict.home.chipHomeIcuNurse,
      role: 'NURSE',
    },
    {
      label: dict.home.chipPhysiotherapy,
      role: 'PHYSIOTHERAPIST',
    },
  ];

  const counts = pulse?.counts ?? {
    countries: 250,
    cities: 178546,
    roles: 11,
    providers: 10,
    reviews: 7,
  };
  const hubs = pulse?.hubs ?? [
    { city: 'New Delhi', country: 'India', flag: '🇮🇳' },
    { city: 'Bengaluru', country: 'India', flag: '🇮🇳' },
    { city: 'Singapore', country: 'Singapore', flag: '🇸🇬' },
    { city: 'Dubai', country: 'UAE', flag: '🇦🇪' },
    { city: 'Bangkok', country: 'Thailand', flag: '🇹🇭' },
    { city: 'London', country: 'United Kingdom', flag: '🇬🇧' },
    { city: 'Berlin', country: 'Germany', flag: '🇩🇪' },
    { city: 'Boston', country: 'United States', flag: '🇺🇸' },
  ];
  const featured = pulse?.featuredProviders ?? [];
  const reviews = pulse?.recentReviews ?? [];
  const providerRoles = roles.filter((r) => r.code !== 'PATIENT');

  function roleLabel(code?: string | null): string {
    if (!code) return 'Member';
    const key = code as keyof typeof dict.roles;
    return dict.roles[key] || code.replaceAll('_', ' ');
  }

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    const url = localePath(
      locale,
      buildDirectorySeoPath({
        role: selectedRole,
        query: searchText.trim(),
      }),
    );
    router.push(url);
  }

  return (
    <div>
      {/* 1. Instant Global Care Search Bar & Clean Path Search */}
      <section
        className="relative z-10 border-b bg-white py-8 shadow-sm"
        style={{ borderColor: 'var(--cms-border)' }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div
            className="rounded-3xl border p-5 shadow-lg sm:p-7"
            style={{
              borderColor: 'var(--cms-border)',
              background:
                'linear-gradient(180deg, #FFFFFF 0%, var(--cms-bg) 100%)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <p
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--cms-primary-dark)' }}
                >
                  {dict.home.searchTitle} · {counts.countries}{' '}
                  {dict.home.countriesLabel} · {counts.cities.toLocaleString()}+{' '}
                  {dict.home.citiesLabel}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                {dict.home.trustFree} · {dict.home.zeroCommission}
              </span>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="mt-4 grid gap-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <label htmlFor="home-search-role" className="sr-only">
                  {dict.home.allRoles}
                </label>
                <select
                  id="home-search-role"
                  value={selectedRole}
                  onChange={(event) => setSelectedRole(event.target.value)}
                  className="h-12 w-full rounded-2xl border bg-white px-4 text-sm font-medium outline-none transition focus:border-[var(--cms-primary)] focus:ring-2 focus:ring-[var(--cms-primary)]/15"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  <option value="">{dict.home.allRoles}</option>
                  {providerRoles.map((r) => (
                    <option key={r.code} value={r.code}>
                      {roleLabel(r.code)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label htmlFor="home-search-query" className="sr-only">
                  {dict.home.searchPlaceholder}
                </label>
                <input
                  id="home-search-query"
                  type="text"
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                  placeholder={dict.home.searchPlaceholder}
                  className="h-12 w-full rounded-2xl border bg-white px-4 text-sm outline-none transition focus:border-[var(--cms-primary)] focus:ring-2 focus:ring-[var(--cms-primary)]/15"
                  style={{ borderColor: 'var(--cms-border)' }}
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-6 text-sm font-semibold text-white shadow-md transition hover:opacity-95"
                  style={{ backgroundColor: 'var(--cms-primary)' }}
                >
                  <span>{dict.home.searchBtn}</span>
                  <span aria-hidden="true">
                    {dict.meta.dir === 'rtl' ? '←' : '→'}
                  </span>
                </button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span
                className="font-semibold"
                style={{ color: 'var(--cms-muted)' }}
              >
                {dict.home.popularLabel}
              </span>
              {popularSearches.map((chip) => {
                const chipHref = localePath(
                  locale,
                  buildDirectorySeoPath({
                    role: chip.role,
                    query: chip.query,
                  }),
                );
                return (
                  <Link
                    key={`${chip.label}-${chip.query || chip.role}`}
                    href={chipHref}
                    className="rounded-full border bg-white px-3 py-1 font-medium transition hover:border-[var(--cms-primary)] hover:text-[var(--cms-primary)]"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    {chip.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Active Global Care Hubs Ribbon -> Clean /<locale>/directory/<City> URLs! */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span
              className="font-semibold uppercase tracking-wider"
              style={{ color: 'var(--cms-muted)' }}
            >
              {dict.home.hubsLabel}
            </span>
            {hubs.map((hub) => {
              const flagImg = hubFlagSrc(hub.country, hub.flag);
              return (
                <Link
                  key={`${hub.city}-${hub.country}`}
                  href={localePath(
                    locale,
                    `/directory/${encodeURIComponent(hub.displayCity || hub.city)}`,
                  )}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-slate-50/80 px-3 py-1 font-medium transition hover:border-[var(--cms-primary)] hover:bg-white"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  {flagImg ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={flagImg}
                      alt=""
                      width={16}
                      height={12}
                      className="h-3 w-4 shrink-0 rounded-[2px] border border-slate-200 object-cover"
                    />
                  ) : (
                    <span>{hub.flag}</span>
                  )}
                  <span>{hub.displayCity || hub.city}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Featured Global Specialists, Hospitals & Care Partners */}
      {featured.length > 0 ? (
        <section
          className="border-b py-16 sm:py-20"
          style={{
            backgroundColor: 'var(--cms-bg)',
            borderColor: 'var(--cms-border)',
          }}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p
                  className="text-xs font-bold uppercase tracking-[0.18em]"
                  style={{ color: 'var(--cms-primary)' }}
                >
                  {dict.home.featuredEyebrow} · {counts.providers}+
                </p>
                <h2 className="cms-heading mt-2 text-3xl font-bold leading-tight sm:text-4xl">
                  {dict.home.featuredHeading}
                </h2>
                <p
                  className="mt-3 text-base leading-relaxed"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {dict.home.featuredSubheading}
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href={localePath(locale, '/directory')}
                  className="rounded-full border bg-white px-5 py-2.5 text-sm font-semibold shadow-sm transition hover:bg-slate-50"
                  style={{
                    borderColor: 'var(--cms-border)',
                    color: 'var(--cms-primary-dark)',
                  }}
                >
                  {dict.home.exploreAllBtn} ({counts.providers}+)
                </Link>
                <Link
                  href={localePath(locale, '/auth/sign-up')}
                  className="rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
                  style={{ backgroundColor: 'var(--cms-primary)' }}
                >
                  {dict.home.listProfileBtn}
                </Link>
              </div>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((provider) => (
                <article
                  key={provider.id}
                  className="flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--cms-primary)] hover:shadow-md"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {(() => {
                          const imgSrc = resolveProfileImageSrc(
                            provider.avatarKey,
                          );
                          if (!imgSrc) {
                            return (
                              <div
                                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold text-white"
                                style={{
                                  backgroundColor: 'var(--cms-primary)',
                                }}
                              >
                                {provider.displayName.slice(0, 1).toUpperCase()}
                              </div>
                            );
                          }
                          return (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={imgSrc}
                              alt={provider.displayName}
                              className={`shrink-0 border object-cover ${
                                isCampusPhotoSrc(imgSrc)
                                  ? 'h-12 w-16 rounded-xl'
                                  : 'h-12 w-12 rounded-full'
                              }`}
                              style={{ borderColor: 'var(--cms-border)' }}
                            />
                          );
                        })()}
                        <div>
                          <span
                            className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: 'var(--cms-tint)',
                              color: 'var(--cms-primary-dark)',
                            }}
                          >
                            {roleLabel(provider.role)}
                          </span>
                          <h3 className="mt-1 text-base font-bold leading-snug">
                            {provider.displayName}
                          </h3>
                        </div>
                      </div>

                      {provider.isFeatured ? (
                        <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          ★ {dict.home.featuredBadge}
                        </span>
                      ) : null}
                    </div>

                    {provider.primarySpecialty || provider.professionalTitle ? (
                      <p className="mt-3 text-sm font-medium leading-snug">
                        {provider.primarySpecialty || provider.professionalTitle}
                      </p>
                    ) : null}

                    <div
                      className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs"
                      style={{ color: 'var(--cms-muted)' }}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {provider.countryCode ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/images/flags/${provider.countryCode.toLowerCase()}.svg`}
                            alt=""
                            width={15}
                            height={11}
                            className="h-[11px] w-[15px] shrink-0 rounded-[2px] border border-slate-200 object-cover"
                          />
                        ) : null}
                        <span>
                          {[provider.cityName, provider.countryName]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </span>
                      {provider.experienceYears ? (
                        <span>
                          · {provider.experienceYears}+ {dict.home.yrsExp}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div
                    className="mt-5 flex items-center justify-between border-t pt-4"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                        <span className="text-amber-500">★</span>
                        {provider.ratingCount > 0
                          ? `${provider.ratingAvg.toFixed(1)} (${provider.ratingCount})`
                          : dict.home.newBadge}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          provider.isVerifiedBadge
                            ? 'bg-emerald-50 text-emerald-800'
                            : provider.listingSource ===
                                'UNCLAIMED_PUBLIC_REFERENCE'
                              ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {provider.isVerifiedBadge
                          ? dict.home.adminCheckedBadge
                          : provider.listingSource ===
                              'UNCLAIMED_PUBLIC_REFERENCE'
                            ? 'Unclaimed · Public Reference'
                            : dict.home.selfDeclaredBadge}
                      </span>
                    </div>

                    <Link
                      href={localePath(
                        locale,
                        `/directory/${provider.slug || provider.id}`,
                      )}
                      className="text-xs font-bold hover:underline"
                      style={{ color: 'var(--cms-primary)' }}
                    >
                      {dict.home.viewBtn}{' '}
                      {dict.meta.dir === 'rtl' ? '←' : '→'}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. Verified Community Voices + High-Conversion Registration Magnet */}
      <section
        className="border-b bg-white py-16 sm:py-20"
        style={{ borderColor: 'var(--cms-border)' }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {reviews.length > 0 ? (
            <div className="mb-14">
              <div className="mx-auto max-w-2xl text-center">
                <p
                  className="text-xs font-bold uppercase tracking-[0.18em]"
                  style={{ color: 'var(--cms-primary)' }}
                >
                  {dict.home.storiesEyebrow}
                </p>
                <h2 className="cms-heading mt-2 text-3xl font-bold sm:text-4xl">
                  {dict.home.storiesHeading}
                </h2>
              </div>

              <div className="mt-8 grid gap-5 md:grid-cols-3">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-col justify-between rounded-3xl border p-6 shadow-sm"
                    style={{
                      borderColor: 'var(--cms-border)',
                      backgroundColor: 'var(--cms-bg)',
                    }}
                  >
                    <div>
                      <div className="flex items-center gap-1 text-amber-500">
                        {'★★★★★'.slice(0, rev.rating)}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>
                    <div
                      className="mt-5 border-t pt-3.5 text-xs"
                      style={{ borderColor: 'var(--cms-border)' }}
                    >
                      <p className="font-bold">
                        {rev.authorName} · {rev.authorCountry}
                      </p>
                      <Link
                        href={localePath(
                          locale,
                          `/directory/${rev.providerSlug || rev.providerId}`,
                        )}
                        className="mt-0.5 block font-medium hover:underline"
                        style={{ color: 'var(--cms-primary)' }}
                      >
                        {rev.providerName} (
                        {rev.providerCity || rev.providerCountry})
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div
            className="overflow-hidden rounded-3xl p-8 text-white shadow-xl sm:p-11"
            style={{
              background:
                'linear-gradient(135deg, var(--cms-primary-dark) 0%, var(--cms-primary) 55%, var(--cms-secondary) 100%)',
            }}
          >
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" />
                  {dict.home.joinBannerBadge}
                </span>
                <h3 className="cms-heading mt-4 text-2xl font-bold leading-snug sm:text-3xl">
                  {dict.home.joinBannerHeading}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                  {dict.home.joinBannerSubheading}
                </p>
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-emerald-200">
                  <span>✓ {dict.home.trustFree}</span>
                  <span>✓ {dict.home.trustPrivacy}</span>
                  <span>✓ {dict.home.trust2fa}</span>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:flex-col">
                <Link
                  href={`${localePath(locale, '/auth/sign-up')}?role=PATIENT`}
                  className="flex items-center justify-between rounded-2xl bg-white px-6 py-4 text-sm font-bold shadow-md transition hover:bg-slate-50"
                  style={{ color: 'var(--cms-primary-dark)' }}
                >
                  <span>{dict.home.joinPatientBtn}</span>
                  <span aria-hidden="true">
                    {dict.meta.dir === 'rtl' ? '←' : '→'}
                  </span>
                </Link>
                <Link
                  href={`${localePath(locale, '/auth/sign-up')}?role=DOCTOR`}
                  className="flex items-center justify-between rounded-2xl border border-white/35 bg-white/10 px-6 py-4 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <span>{dict.home.joinProviderBtn}</span>
                  <span aria-hidden="true">
                    {dict.meta.dir === 'rtl' ? '←' : '→'}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
