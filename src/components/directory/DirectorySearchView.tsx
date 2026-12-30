'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useCallback, useEffect, useState } from 'react';
import { SearchableSelect } from '@/components/SearchableSelect';
import { ShareBar } from '@/components/directory/ShareBar';
import { StarDisplay } from '@/components/directory/StarRating';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { api, getToken } from '@/lib/api';

type Country = {
  id: number;
  iso2: string;
  name: string;
  displayName?: string;
  phoneCode?: string;
  flag?: string | null;
};
type StateItem = { id: number; name: string; displayName?: string };
type DistrictItem = { id: number; name: string; displayName?: string };
type CityItem = { id: number; name: string; displayName?: string };
type RoleOpt = { code: string; label: string };

type CmsSearchMatch = {
  pageSlug: string;
  pageTitle: string;
  sectionId: string;
  sectionTitle: string;
  sectionType: string;
  snippet: string;
  href: string;
};

type DirectoryCard = {
  id: string;
  isFeatured: boolean;
  isVerifiedBadge?: boolean;
  credentialStatus?: string;
  displayName?: string;
  role?: string;
  roleLabel?: string;
  profession?: string;
  location?: {
    city?: string | null;
    district?: string | null;
    state?: string | null;
    country?: string | null;
    countryIso2?: string | null;
    countryFlag?: string | null;
  };
  ratingAvg?: number;
  ratingCount?: number;
  experienceYears?: number | null;
  avatarKey?: string | null;
  hasPhoto?: boolean;
  phoneState?: string;
  phoneDisplay?: string | null;
};

type SearchResponse = {
  items: DirectoryCard[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isMember: boolean;
  profileRequiresLogin: boolean;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const CLIENT_GEO_LABELS: Record<string, Record<string, string>> = {
  'new delhi': {
    cn: '新德里',
    hi: 'नई दिल्ली',
    ar: 'نيودلهي',
    es: 'Nueva Delhi',
    de: 'Neu-Delhi',
  },
  india: {
    cn: '印度',
    hi: 'भारत',
    ar: 'الهند',
    fr: 'Inde',
    de: 'Indien',
    sv: 'Indien',
  },
  bengaluru: {
    cn: '班加罗尔',
    hi: 'बेंगलुरु',
    ar: 'بنغالورو',
    fr: 'Bangalore',
    es: 'Bangalore',
  },
  gurugram: { cn: '古尔冈', hi: 'गुरुग्राम', ar: 'غوروغرام' },
  jaipur: { cn: '斋浦尔', hi: 'जयपुर', ar: 'جايبور' },
  nagpur: { cn: '那格浦尔', hi: 'नागपुर', ar: 'ناغبور' },
  thane: { cn: '塔那', hi: 'ठाणे', ar: 'ثان' },
  vellore: { cn: '韦洛尔', hi: 'वेल्लोर', ar: 'فيلور' },
  mumbai: { cn: '孟买', hi: 'मुंबई', ar: 'مومباي', es: 'Bombay' },
  chennai: { cn: '钦奈', hi: 'चेन्नई', ar: 'تشيناي' },
  singapore: {
    cn: '新加坡',
    hi: 'सिंगापुर',
    ar: 'سنغافورة',
    fr: 'Singapour',
    de: 'Singapur',
    es: 'Singapur',
  },
  dubai: { cn: '迪拜', hi: 'दुबई', ar: 'دبي', fr: 'Dubaï', es: 'Dubái' },
  london: {
    cn: '伦敦',
    hi: 'लंदन',
    ar: 'لندن',
    fr: 'Londres',
    es: 'Londres',
    nl: 'Londen',
  },
  berlin: {
    cn: '柏林',
    hi: 'बर्लिन',
    ar: 'برلين',
    es: 'Berlín',
    nl: 'Berlijn',
  },
};

function localizeQueryDisplay(term: string, locale: string): string {
  if (!term || locale === 'en') return term;
  const hit = CLIENT_GEO_LABELS[term.trim().toLowerCase()]?.[locale];
  return hit || term;
}

export function DirectorySearchView({
  initialPathQuery,
}: {
  initialPathQuery?: string;
}) {
  return (
    <Suspense
      fallback={
        <main
          className="mx-auto max-w-6xl px-4 py-12 text-sm"
          style={{ color: 'var(--cms-muted)' }}
        >
          …
        </main>
      }
    >
      <DirectorySearchInner initialPathQuery={initialPathQuery} />
    </Suspense>
  );
}

export default function DirectorySearchPage() {
  return <DirectorySearchView />;
}

function DirectorySearchInner({
  initialPathQuery,
}: {
  initialPathQuery?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, t, href } = useLocale();
  const [roles, setRoles] = useState<RoleOpt[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [states, setStates] = useState<StateItem[]>([]);
  const [districts, setDistricts] = useState<DistrictItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);

  const [q, setQ] = useState(() =>
    localizeQueryDisplay(
      initialPathQuery ?? searchParams.get('q') ?? '',
      locale,
    ),
  );
  const [role, setRole] = useState(() => searchParams.get('role') || '');
  const [countryIso2, setCountryIso2] = useState('');
  const [countryId, setCountryId] = useState('');
  const [stateId, setStateId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [cityId, setCityId] = useState('');
  const [cityText, setCityText] = useState('');
  const [expBand, setExpBand] = useState('');
  const [minRating, setMinRating] = useState('');
  const [sort, setSort] = useState('featured_rating');
  const [page, setPage] = useState(1);

  const [results, setResults] = useState<SearchResponse | null>(null);
  const [cmsMatches, setCmsMatches] = useState<CmsSearchMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [error, setError] = useState('');

  const experienceBands = [
    { value: '', label: t.directory.anyExperience },
    { value: '0-2', label: t.directory.exp0_2 },
    { value: '3-5', label: t.directory.exp3_5 },
    { value: '6-10', label: t.directory.exp6_10 },
    { value: '10+', label: t.directory.exp10Plus },
  ];

  useEffect(() => {
    Promise.all([
      api<{ roles: RoleOpt[] }>(
        `/directory/config?lang=${encodeURIComponent(locale)}`,
      ),
      api<{ countries: Country[] }>(
        `/locations/countries?lang=${encodeURIComponent(locale)}`,
      ),
    ])
      .then(([cfg, cData]) => {
        setRoles(cfg.roles);
        setCountries(cData.countries);
      })
      .catch(() => {});
  }, [locale]);

  useEffect(() => {
    if (!countryIso2) {
      setStates([]);
      return;
    }
    api<{ states: StateItem[] }>(
      `/locations/countries/${countryIso2}/states?lang=${encodeURIComponent(locale)}`,
    )
      .then((res) => setStates(res.states))
      .catch(() => setStates([]));
  }, [countryIso2, locale]);

  useEffect(() => {
    if (!stateId) {
      setDistricts([]);
      setCities([]);
      return;
    }
    Promise.all([
      api<{ districts: DistrictItem[] }>(
        `/locations/states/${stateId}/districts?lang=${encodeURIComponent(locale)}`,
      ),
      api<{ cities: CityItem[] }>(
        `/locations/states/${stateId}/cities?limit=200&lang=${encodeURIComponent(locale)}`,
      ),
    ])
      .then(([dRes, cRes]) => {
        setDistricts(dRes.districts);
        setCities(cRes.cities);
      })
      .catch(() => {
        setDistricts([]);
        setCities([]);
      });
  }, [stateId, locale]);

  useEffect(() => {
    if (!districtId) return;
    api<{ cities: CityItem[] }>(
      `/locations/districts/${districtId}/cities?limit=200&lang=${encodeURIComponent(locale)}`,
    )
      .then((res) => setCities(res.cities))
      .catch(() => setCities([]));
  }, [districtId, locale]);

  const runSearch = useCallback(
    async (targetPage = 1) => {
      setLoading(true);
      setError('');
      setRequiresLogin(false);
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (role) params.set('role', role);
      if (countryId) params.set('countryId', countryId);
      if (stateId) params.set('stateId', stateId);
      if (districtId) params.set('districtId', districtId);
      if (cityId) {
        params.set('cityId', cityId);
      } else if (cityText.trim()) {
        params.set('cityName', cityText.trim());
      }
      if (expBand === '0-2') {
        params.set('minExperience', '0');
        params.set('maxExperience', '2');
      } else if (expBand === '3-5') {
        params.set('minExperience', '3');
        params.set('maxExperience', '5');
      } else if (expBand === '6-10') {
        params.set('minExperience', '6');
        params.set('maxExperience', '10');
      } else if (expBand === '10+') {
        params.set('minExperience', '10');
      }
      if (minRating) params.set('minRating', minRating);
      params.set('sort', sort);
      params.set('page', String(targetPage));
      params.set('limit', '12');
      params.set('lang', locale);

      try {
        const token = getToken();
        const reqHeaders: Record<string, string> = { 'x-pc-locale': locale };
        if (token) reqHeaders.Authorization = `Bearer ${token}`;

        const [res, cmsRes] = await Promise.all([
          fetch(`${API_URL}/directory/search?${params.toString()}`, {
            headers: reqHeaders,
          }),
          q.trim()
            ? fetch(
                `${API_URL}/cms/search?q=${encodeURIComponent(q.trim())}&lang=${encodeURIComponent(locale)}`,
                { headers: { 'x-pc-locale': locale } },
              )
                .then((r) =>
                  r.ok
                    ? (r.json() as Promise<{ items: CmsSearchMatch[] }>)
                    : { items: [] },
                )
                .catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] as CmsSearchMatch[] }),
        ]);

        setCmsMatches(cmsRes.items || []);

        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          setRequiresLogin(true);
          setResults(null);
          return;
        }
        if (!res.ok) {
          throw new Error(data.message || 'Search failed');
        }
        setResults(data as SearchResponse);
        setPage(targetPage);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to search directory',
        );
      } finally {
        setLoading(false);
      }
    },
    [
      q,
      role,
      countryId,
      stateId,
      districtId,
      cityId,
      cityText,
      expBand,
      minRating,
      sort,
      locale,
    ],
  );

  useEffect(() => {
    if (initialPathQuery !== undefined) {
      setQ(localizeQueryDisplay(initialPathQuery, locale));
    }
  }, [initialPathQuery, locale]);

  useEffect(() => {
    void runSearch(1);
  }, [runSearch]);

  function buildCleanDirectoryUrl(nextQ: string, nextRole: string) {
    const trimmed = nextQ.trim();
    const base = trimmed
      ? href(`/directory/${encodeURIComponent(trimmed)}`)
      : href('/directory');
    return nextRole ? `${base}?role=${encodeURIComponent(nextRole)}` : base;
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    router.push(buildCleanDirectoryUrl(q, role), { scroll: false });
    void runSearch(1);
  }

  function clearFilters() {
    setQ('');
    setRole('');
    setCountryIso2('');
    setCountryId('');
    setStateId('');
    setDistrictId('');
    setCityId('');
    setCityText('');
    setExpBand('');
    setMinRating('');
    setSort('featured_rating');
    router.push(href('/directory'), { scroll: false });
  }

  const sharePath = buildCleanDirectoryUrl(q, role);
  const localizedRoleLabel = (code?: string, fallback?: string) => {
    if (!code) return fallback || '';
    const key = code as keyof typeof t.roles;
    return fallback || t.roles[key] || code;
  };

  const localizedHeadingQuery = initialPathQuery
    ? localizeQueryDisplay(initialPathQuery, locale)
    : '';

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p
            className="text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: 'var(--cms-primary)' }}
          >
            {t.nav.findCare}
          </p>
          <h1 className="cms-heading mt-2 text-3xl font-bold sm:text-5xl">
            {localizedHeadingQuery
              ? t.directory.searchResultsFor.replace(
                  '{query}',
                  localizedHeadingQuery,
                )
              : t.directory.title}
          </h1>
          <p
            className="mt-3 text-base leading-relaxed"
            style={{ color: 'var(--cms-muted)' }}
          >
            {t.directory.subtitle}{' '}
            <Link
              href={href('/safety')}
              className="font-semibold underline"
              style={{ color: 'var(--cms-primary)' }}
            >
              {t.nav.safety}
            </Link>
            .
          </p>
        </div>
        <ShareBar path={sharePath} title={t.directory.title} compact />
      </div>

      {roles.length ? (
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setRole('');
              router.push(buildCleanDirectoryUrl(q, ''), { scroll: false });
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !role ? 'text-white shadow-sm' : 'border bg-white'
            }`}
            style={{
              backgroundColor: !role ? 'var(--cms-primary)' : undefined,
              borderColor: 'var(--cms-border)',
            }}
          >
            {t.directory.allRoles}
          </button>
          {roles.map((r) => (
            <button
              key={r.code}
              type="button"
              onClick={() => {
                setRole(r.code);
                router.push(buildCleanDirectoryUrl(q, r.code), {
                  scroll: false,
                });
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                role === r.code ? 'text-white shadow-sm' : 'border bg-white'
              }`}
              style={{
                backgroundColor:
                  role === r.code ? 'var(--cms-primary)' : undefined,
                borderColor: 'var(--cms-border)',
              }}
            >
              {localizedRoleLabel(r.code, r.label)}
            </button>
          ))}
        </div>
      ) : null}

      {requiresLogin ? (
        <section
          className="mt-8 rounded-3xl border bg-white p-10 text-center shadow-sm"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <h2 className="cms-heading text-2xl font-semibold">
            {t.directory.loginRequiredSearchTitle}
          </h2>
          <p
            className="mx-auto mt-2 max-w-md text-sm"
            style={{ color: 'var(--cms-muted)' }}
          >
            {t.directory.loginRequiredSearchSub}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={href('/auth/login?next=/directory')}
              className="rounded-full px-6 py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--cms-primary)' }}
            >
              {t.nav.signIn}
            </Link>
            <Link
              href={href('/auth/sign-up')}
              className="rounded-full border px-6 py-3 text-sm font-semibold"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              {t.nav.joinFree}
            </Link>
          </div>
        </section>
      ) : (
        <>
          <form
            onSubmit={onSubmit}
            className="mt-8 space-y-4 border bg-white p-6 shadow-sm"
            style={{
              borderColor: 'var(--cms-border)',
              borderRadius: 'var(--cms-card-radius)',
            }}
          >
            <div className="grid gap-3 md:grid-cols-12">
              <div className="md:col-span-5">
                <label
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {t.directory.keywordLabel}
                </label>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t.directory.keywordPlaceholder}
                  className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                />
              </div>
              <div className="md:col-span-3">
                <label
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {t.directory.roleFilterLabel}
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-1 w-full rounded-xl border bg-white px-3 py-2.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  <option value="">{t.directory.allActiveRoles}</option>
                  {roles.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {t.directory.experienceLabel}
                </label>
                <select
                  value={expBand}
                  onChange={(e) => setExpBand(e.target.value)}
                  className="mt-1 w-full rounded-xl border bg-white px-3 py-2.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  {experienceBands.map((band) => (
                    <option key={band.value} value={band.value}>
                      {band.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label
                  className="text-xs font-semibold uppercase"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {t.directory.ratingLabel}
                </label>
                <select
                  value={minRating}
                  onChange={(e) => setMinRating(e.target.value)}
                  className="mt-1 w-full rounded-xl border bg-white px-3 py-2.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  <option value="">{t.directory.anyRating}</option>
                  <option value="4">{t.directory.stars4Plus}</option>
                  <option value="3">{t.directory.stars3Plus}</option>
                  <option value="2">{t.directory.stars2Plus}</option>
                  <option value="1">{t.directory.stars1Plus}</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-4">
              <SearchableSelect
                label={t.directory.countryLabel}
                placeholder={t.directory.anyCountry}
                value={countryIso2}
                options={countries.map((c) => {
                  const locName = c.displayName || c.name;
                  return {
                    value: c.iso2,
                    label: c.phoneCode
                      ? `${locName} (+${c.phoneCode})`
                      : locName,
                    searchText: `${c.name} ${c.iso2} ${c.phoneCode || ''}`,
                    iconUrl:
                      c.flag || `/images/flags/${c.iso2.toLowerCase()}.svg`,
                  };
                })}
                onChange={(iso2) => {
                  const found = countries.find((c) => c.iso2 === iso2);
                  setCountryIso2(iso2);
                  setCountryId(found ? String(found.id) : '');
                  setStateId('');
                  setDistrictId('');
                  setCityId('');
                }}
              />
              <SearchableSelect
                label={t.directory.stateLabel}
                placeholder={
                  countryIso2
                    ? t.directory.anyState
                    : t.directory.selectCountryFirst
                }
                value={stateId}
                disabled={!countryIso2}
                options={states.map((s) => ({
                  value: String(s.id),
                  label: s.displayName || s.name,
                  searchText: s.name,
                }))}
                onChange={(val) => {
                  setStateId(val);
                  setDistrictId('');
                  setCityId('');
                }}
              />
              <SearchableSelect
                label={t.directory.districtLabel}
                placeholder={
                  stateId
                    ? t.directory.anyDistrict
                    : t.directory.selectStateFirst
                }
                value={districtId}
                disabled={!stateId}
                options={districts.map((d) => ({
                  value: String(d.id),
                  label: d.displayName || d.name,
                  searchText: d.name,
                }))}
                onChange={(val) => {
                  setDistrictId(val);
                  setCityId('');
                }}
              />
              <SearchableSelect
                label={t.directory.cityLabel}
                placeholder={
                  stateId ? t.directory.anyCity : t.directory.selectStateFirst
                }
                value={cityId}
                disabled={!stateId}
                options={cities.map((c) => ({
                  value: String(c.id),
                  label: c.displayName || c.name,
                  searchText: c.name,
                }))}
                onSearch={(query) => {
                  const base = districtId
                    ? `/locations/districts/${districtId}/cities`
                    : stateId
                      ? `/locations/states/${stateId}/cities`
                      : null;
                  if (!base) return;
                  const params = new URLSearchParams({
                    limit: '200',
                    lang: locale,
                  });
                  if (query.trim()) params.set('q', query.trim());
                  api<{ cities: CityItem[] }>(`${base}?${params.toString()}`)
                    .then((res) => setCities(res.cities))
                    .catch(() => {});
                }}
                onChange={(val) => {
                  setCityId(val);
                  setCityText('');
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  value={cityText}
                  onChange={(e) => {
                    setCityText(e.target.value);
                    if (e.target.value) setCityId('');
                  }}
                  placeholder={t.directory.customCityPlaceholder}
                  className="rounded-xl border px-3 py-1.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="rounded-xl border bg-white px-3 py-1.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  <option value="featured_rating">
                    {t.directory.sortFeatured}
                  </option>
                  <option value="rating">{t.directory.sortRating}</option>
                  <option value="experience">
                    {t.directory.sortExperience}
                  </option>
                  <option value="newest">{t.directory.sortNewest}</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-full border px-4 py-2 text-sm font-medium"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  {t.directory.clearFilters}
                </button>
                <button
                  type="submit"
                  className="rounded-full px-6 py-2 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--cms-primary)' }}
                >
                  {t.directory.searchBtn}
                </button>
              </div>
            </div>
          </form>

          {error ? (
            <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          {/* Unified Database CMS Page & Hospital Guide Matches */}
          {!loading && q.trim() && cmsMatches.length > 0 ? (
            <section
              className="mt-6 rounded-3xl border bg-white p-6 shadow-xs"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    className="text-base font-bold"
                    style={{ color: 'var(--cms-primary-dark)' }}
                  >
                    {t.directory.cmsMatchesTitle.replace('{query}', q.trim())}
                  </h2>
                  <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>
                    {t.directory.cmsMatchesSubtitle}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {cmsMatches.slice(0, 4).map((m) => (
                  <Link
                    key={m.sectionId}
                    href={href(m.href)}
                    className="flex flex-col justify-between rounded-2xl border p-4 transition hover:border-[var(--cms-primary)] hover:bg-slate-50/70"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    <div>
                      <span
                        className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: 'var(--cms-tint)',
                          color: 'var(--cms-primary-dark)',
                        }}
                      >
                        {m.pageTitle}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold">
                        {m.sectionTitle}
                      </h3>
                      <p
                        className="mt-1 line-clamp-2 text-xs leading-relaxed"
                        style={{ color: 'var(--cms-muted)' }}
                      >
                        {m.snippet}
                      </p>
                    </div>
                    <span
                      className="mt-2.5 text-xs font-semibold"
                      style={{ color: 'var(--cms-primary)' }}
                    >
                      {t.directory.openSectionBtn}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <div
            className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm"
            style={{ color: 'var(--cms-muted)' }}
          >
            <p>
              {loading
                ? '…'
                : t.directory.profilesFound.replace(
                    '{count}',
                    String(results?.total ?? 0),
                  )}
            </p>
            {results && !results.isMember && results.profileRequiresLogin ? (
              <p>
                <Link
                  href={href('/auth/login?next=/directory')}
                  className="font-semibold underline"
                  style={{ color: 'var(--cms-primary)' }}
                >
                  {t.directory.signInForFull}
                </Link>
              </p>
            ) : null}
          </div>

          {!loading && results && results.items.length === 0 ? (
            <div
              className="mt-6 rounded-2xl border border-dashed bg-white p-12 text-center"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <h2 className="cms-heading text-2xl font-semibold">
                {t.directory.noProfilesTitle}
              </h2>
              <p
                className="mt-2 text-sm"
                style={{ color: 'var(--cms-muted)' }}
              >
                {t.directory.noProfilesSubtitle}
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {(results?.items ?? []).map((item) => {
                const locParts = [
                  item.location?.city,
                  item.location?.district,
                  item.location?.state,
                  item.location?.country,
                ].filter(Boolean);
                const dedupLoc = locParts.filter(
                  (p, i) => i === 0 || p !== locParts[i - 1],
                );
                const locText = dedupLoc.join(', ');

                return (
                  <article
                    key={item.id}
                    className={`flex flex-col border bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                      item.isFeatured ? 'ring-2 ring-amber-400/70' : ''
                    }`}
                    style={{
                      borderColor: 'var(--cms-border)',
                      borderRadius: 'var(--cms-card-radius)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {item.isFeatured ? (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                              ★ {t.home.featuredBadge}
                            </span>
                          ) : null}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              item.isVerifiedBadge
                                ? 'bg-teal-50 text-teal-900'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.isVerifiedBadge
                              ? t.home.adminCheckedBadge
                              : t.home.selfDeclaredBadge}
                          </span>
                        </div>
                        <h2 className="text-lg font-semibold leading-snug">
                          {item.displayName}
                        </h2>
                        {item.profession || item.roleLabel ? (
                          <p
                            className="mt-0.5 text-sm font-medium"
                            style={{ color: 'var(--cms-primary)' }}
                          >
                            {item.profession || item.roleLabel}
                          </p>
                        ) : null}
                      </div>
                      {item.avatarKey ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/avatars/${item.avatarKey}.svg`}
                          alt=""
                          className="h-12 w-12 shrink-0 rounded-full border"
                          style={{ borderColor: 'var(--cms-border)' }}
                        />
                      ) : null}
                    </div>

                    {locText ? (
                      <p
                        className="mt-3 flex items-center gap-1.5 text-sm"
                        style={{ color: 'var(--cms-muted)' }}
                      >
                        {item.location?.countryIso2 ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={
                              item.location.countryFlag ||
                              `/images/flags/${item.location.countryIso2.toLowerCase()}.svg`
                            }
                            alt=""
                            width={16}
                            height={12}
                            className="h-3 w-4 shrink-0 rounded-[2px] border border-slate-200 object-cover"
                          />
                        ) : null}
                        <span>{locText}</span>
                      </p>
                    ) : null}

                    {item.experienceYears !== undefined &&
                    item.experienceYears !== null ? (
                      <p
                        className="mt-1.5 text-xs font-medium"
                        style={{ color: 'var(--cms-muted)' }}
                      >
                        {t.directory.yrsExperienceCard.replace(
                          '{years}',
                          String(item.experienceYears),
                        )}
                      </p>
                    ) : null}

                    {item.ratingAvg !== undefined ? (
                      <div className="mt-3">
                        <StarDisplay
                          rating={item.ratingAvg}
                          count={item.ratingCount}
                        />
                      </div>
                    ) : null}

                    <div
                      className="mt-5 flex items-center justify-between border-t pt-4"
                      style={{ borderColor: 'var(--cms-border)' }}
                    >
                      <Link
                        href={href(`/directory/${item.id}`)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                        style={{ color: 'var(--cms-primary-dark)' }}
                      >
                        <span>
                          {!results?.isMember && results?.profileRequiresLogin
                            ? t.directory.signInForFull
                            : t.directory.viewFullProfile}
                        </span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {results && results.totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => runSearch(page - 1)}
                className="rounded-full border bg-white px-4 py-2 text-sm disabled:opacity-40"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                {t.directory.prevPage}
              </button>
              <span className="text-sm" style={{ color: 'var(--cms-muted)' }}>
                {t.directory.pageOf
                  .replace('{page}', String(page))
                  .replace('{total}', String(results.totalPages))}
              </span>
              <button
                type="button"
                disabled={page >= results.totalPages}
                onClick={() => runSearch(page + 1)}
                className="rounded-full border bg-white px-4 py-2 text-sm disabled:opacity-40"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                {t.directory.nextPage}
              </button>
            </div>
          ) : null}
        </>
      )}
    </main>
  );
}
