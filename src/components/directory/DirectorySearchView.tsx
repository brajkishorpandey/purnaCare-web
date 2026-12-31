'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useCallback, useEffect, useState } from 'react';
import { SearchableSelect } from '@/components/SearchableSelect';
import { ShareBar } from '@/components/directory/ShareBar';
import { StarDisplay } from '@/components/directory/StarRating';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { api, getToken } from '@/lib/api';
import { buildDirectorySeoPath } from '@/lib/directorySeo';
import {
  isCampusPhotoSrc,
  resolveProfileImageSrc,
} from '@/lib/profileImage';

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

type HospitalMeta = {
  imageUrl?: string | null;
  galleryImages?: string[];
  photoCount?: number;
  accreditations?: string[];
  yearEstablished?: number | null;
  bedCount?: string | null;
  website?: string | null;
  contactEmail?: string | null;
  facilities?: string[];
  hasFreeOption?: boolean;
  costNote?: string | null;
  internationalDesk?: string | null;
};

type DirectoryCard = {
  id: string;
  slug?: string;
  isFeatured: boolean;
  isVerifiedBadge?: boolean;
  listingSource?:
    | 'UNCLAIMED_PUBLIC_REFERENCE'
    | 'DOCUMENT_VERIFIED'
    | 'SELF_DECLARED_MEMBER';
  isHospital?: boolean;
  publicFullDetails?: boolean;
  credentialStatus?: string;
  displayName?: string;
  role?: string;
  roleLabel?: string;
  profession?: string;
  primarySpecialty?: string | null;
  addressLine1?: string | null;
  postalCode?: string | null;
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
  emailDisplay?: string | null;
  hospitalType?: string | null;
  treatments?: string[];
  shortDescription?: string | null;
  hospitalMeta?: HospitalMeta;
};

type FacetOption = {
  value: string;
  label: string;
  count: number;
  flag?: string | null;
};

type DirectoryFacets = {
  roles: Array<{ code: string; label: string; count: number }>;
  countries?: FacetOption[];
  states: FacetOption[];
  cities: FacetOption[];
  accreditations: FacetOption[];
  specialties: FacetOption[];
  hospitalTypes?: FacetOption[];
  freeConsultCount: number;
};

type SearchResponse = {
  items: DirectoryCard[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isMember: boolean;
  profileRequiresLogin: boolean;
  publicFullHospitalDetails?: boolean;
  facets?: DirectoryFacets;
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
  hyderabad: { cn: '海得拉巴', hi: 'हैदराबाद', ar: 'حيدر أباد' },
  kochi: { cn: '科钦', hi: 'कोच्चि', ar: 'كوتشي' },
  chandigarh: { cn: '昌迪加尔', hi: 'चंडीगढ़', ar: 'تشانديغار' },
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

function toggleInList(list: string[], value: string): string[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

function safeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return null;
}

export function DirectorySearchView({
  initialPathQuery,
  initialRole,
  initialCountries,
}: {
  initialPathQuery?: string;
  initialRole?: string;
  initialCountries?: string[];
}) {
  return (
    <Suspense
      fallback={
        <main
          className="mx-auto max-w-7xl px-4 py-12 text-sm"
          style={{ color: 'var(--cms-muted)' }}
        >
          …
        </main>
      }
    >
      <DirectorySearchInner
        initialPathQuery={initialPathQuery}
        initialRole={initialRole}
        initialCountries={initialCountries}
      />
    </Suspense>
  );
}

export default function DirectorySearchPage() {
  return <DirectorySearchView />;
}

function FacetAccordion({
  title,
  count,
  defaultOpen = true,
  children,
}: {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div
      className="border-b py-3.5 last:border-b-0"
      style={{ borderColor: 'var(--cms-border)' }}
    >
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800">
          {title}
          {count && count > 0 ? (
            <span
              className="rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: 'var(--cms-primary)' }}
            >
              {count}
            </span>
          ) : null}
        </span>
        <span className="text-xs font-bold text-slate-500">
          {open ? '−' : '+'}
        </span>
      </button>
      {open ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}

function DirectorySearchInner({
  initialPathQuery,
  initialRole,
  initialCountries,
}: {
  initialPathQuery?: string;
  initialRole?: string;
  initialCountries?: string[];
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
  const [role, setRole] = useState(
    () => initialRole ?? searchParams.get('role') ?? '',
  );
  const [selectedCountries, setSelectedCountries] = useState<string[]>(() =>
    initialCountries && initialCountries.length > 0
      ? initialCountries
      : (searchParams.get('country') || searchParams.get('countries') || '')
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean),
  );
  const [countryFilterQ, setCountryFilterQ] = useState('');
  const [selectedStates, setSelectedStates] = useState<string[]>(() =>
    (searchParams.get('state') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const [selectedCities, setSelectedCities] = useState<string[]>(() =>
    (searchParams.get('city') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const [selectedAccs, setSelectedAccs] = useState<string[]>(() =>
    (searchParams.get('accreditation') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const [selectedSpecs, setSelectedSpecs] = useState<string[]>(() =>
    (searchParams.get('specialty') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const [selectedTypes, setSelectedTypes] = useState<string[]>(() =>
    (searchParams.get('hospitalType') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const [freeConsultOnly, setFreeConsultOnly] = useState(
    () => searchParams.get('freeConsult') === 'true',
  );

  // Advanced global cascading geo filters
  const [countryIso2, setCountryIso2] = useState('');
  const [countryId, setCountryId] = useState('');
  const [stateId, setStateId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [cityId, setCityId] = useState('');
  const [cityText, setCityText] = useState('');

  // Inline searches inside CollegeDekho-style facet lists
  const [stateFilterQ, setStateFilterQ] = useState('');
  const [cityFilterQ, setCityFilterQ] = useState('');
  const [specFilterQ, setSpecFilterQ] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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
      if (selectedCountries.length > 0)
        params.set('countryCodes', selectedCountries.join(','));
      if (selectedStates.length > 0)
        params.set('stateNames', selectedStates.join(','));
      if (selectedCities.length > 0)
        params.set('cityNames', selectedCities.join(','));
      if (selectedAccs.length > 0)
        params.set('accreditation', selectedAccs.join(','));
      if (selectedSpecs.length > 0)
        params.set('specialty', selectedSpecs.join(','));
      if (selectedTypes.length > 0)
        params.set('hospitalType', selectedTypes.join(','));
      if (freeConsultOnly) params.set('freeConsult', 'true');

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
      selectedCountries,
      selectedStates,
      selectedCities,
      selectedAccs,
      selectedSpecs,
      selectedTypes,
      freeConsultOnly,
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

  const initialCountriesKey = (initialCountries ?? []).join(',');

  useEffect(() => {
    if (initialPathQuery !== undefined) {
      setQ(localizeQueryDisplay(initialPathQuery, locale));
    }
  }, [initialPathQuery, locale]);

  useEffect(() => {
    if (initialRole !== undefined) {
      setRole(initialRole);
    }
  }, [initialRole]);

  useEffect(() => {
    if (initialCountries !== undefined) {
      setSelectedCountries(initialCountries);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCountriesKey]);

  useEffect(() => {
    void runSearch(1);
  }, [runSearch]);

  function buildCleanDirectoryUrl(
    nextQ: string,
    nextRole: string,
    nextCountries: string[] = selectedCountries,
  ) {
    return href(
      buildDirectorySeoPath({
        role: nextRole,
        countries: nextCountries,
        query: nextQ,
      }),
    );
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    router.push(buildCleanDirectoryUrl(q, role), { scroll: false });
    void runSearch(1);
  }

  function clearFilters() {
    setQ('');
    setRole('');
    setSelectedCountries([]);
    setCountryFilterQ('');
    setSelectedStates([]);
    setSelectedCities([]);
    setSelectedAccs([]);
    setSelectedSpecs([]);
    setSelectedTypes([]);
    setFreeConsultOnly(false);
    setCountryIso2('');
    setCountryId('');
    setStateId('');
    setDistrictId('');
    setCityId('');
    setCityText('');
    setExpBand('');
    setMinRating('');
    setStateFilterQ('');
    setCityFilterQ('');
    setSpecFilterQ('');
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

  const facets = results?.facets;
  const roleCountMap = new Map<string, number>(
    (facets?.roles ?? []).map((r) => [r.code, r.count]),
  );

  const activeFilterCount =
    (role ? 1 : 0) +
    selectedCountries.length +
    selectedStates.length +
    selectedCities.length +
    selectedAccs.length +
    selectedSpecs.length +
    selectedTypes.length +
    (freeConsultOnly ? 1 : 0) +
    (countryId ? 1 : 0) +
    (stateId ? 1 : 0) +
    (districtId ? 1 : 0) +
    (cityId || cityText.trim() ? 1 : 0) +
    (expBand ? 1 : 0) +
    (minRating ? 1 : 0);

  const filteredCountryFacets = (facets?.countries ?? []).filter((c) =>
    `${c.label} ${c.value}`.toLowerCase().includes(countryFilterQ.toLowerCase()),
  );
  const filteredStateFacets = (facets?.states ?? []).filter((s) =>
    `${s.label} ${s.value}`.toLowerCase().includes(stateFilterQ.toLowerCase()),
  );
  const filteredCityFacets = (facets?.cities ?? []).filter((c) =>
    `${c.label} ${c.value}`.toLowerCase().includes(cityFilterQ.toLowerCase()),
  );
  const filteredSpecFacets = (facets?.specialties ?? []).filter((s) =>
    `${s.label} ${s.value}`.toLowerCase().includes(specFilterQ.toLowerCase()),
  );

  const sidebarContent = (
    <div className="space-y-1">
      <div
        className="flex items-center justify-between border-b pb-3"
        style={{ borderColor: 'var(--cms-border)' }}
      >
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </h2>
        </div>
        {activeFilterCount > 0 || q.trim() ? (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-semibold hover:underline"
            style={{ color: 'var(--cms-primary)' }}
          >
            Clear All
          </button>
        ) : null}
      </div>

      {/* 1. Role / Category */}
      <FacetAccordion title={t.directory.roleFilterLabel} count={role ? 1 : 0}>
        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50">
            <span className="flex items-center gap-2">
              <input
                type="radio"
                name="facet-role"
                checked={!role}
                onChange={() => {
                  setRole('');
                  router.push(buildCleanDirectoryUrl(q, ''), { scroll: false });
                }}
                className="accent-[var(--cms-primary)]"
              />
              <span className={!role ? 'font-bold text-slate-900' : 'text-slate-700'}>
                {t.directory.allRoles}
              </span>
            </span>
          </label>
          {roles.map((r) => {
            const cnt = roleCountMap.get(r.code) ?? 0;
            const checked = role === r.code;
            return (
              <label
                key={r.code}
                className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="facet-role"
                    checked={checked}
                    onChange={() => {
                      setRole(r.code);
                      router.push(buildCleanDirectoryUrl(q, r.code), {
                        scroll: false,
                      });
                    }}
                    className="accent-[var(--cms-primary)]"
                  />
                  <span
                    className={checked ? 'font-bold text-slate-900' : 'text-slate-700'}
                  >
                    {localizedRoleLabel(r.code, r.label)}
                  </span>
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {cnt}
                </span>
              </label>
            );
          })}
        </div>
      </FacetAccordion>

      {/* 2. Country Filter (Searchable Multi-Select Checkboxes with Flags!) */}
      {(facets?.countries?.length ?? 0) > 0 ? (
        <FacetAccordion
          title={t.directory.countryLabel}
          count={selectedCountries.length}
        >
          <input
            type="text"
            value={countryFilterQ}
            onChange={(e) => setCountryFilterQ(e.target.value)}
            placeholder="Search country…"
            className="mb-2 w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
            {filteredCountryFacets.map((ct) => {
              const checked = selectedCountries.includes(ct.value);
              return (
                <label
                  key={ct.value}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const nextList = toggleInList(
                          selectedCountries,
                          ct.value,
                        );
                        setSelectedCountries(nextList);
                        router.push(
                          buildCleanDirectoryUrl(q, role, nextList),
                          { scroll: false },
                        );
                      }}
                      className="h-3.5 w-3.5 shrink-0 accent-[var(--cms-primary)]"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        ct.flag ||
                        `/images/flags/${ct.value.toLowerCase()}.svg`
                      }
                      alt=""
                      className="h-3 w-4 shrink-0 rounded-[2px] border border-slate-200 object-cover"
                    />
                    <span
                      className={
                        checked
                          ? 'truncate font-bold text-slate-900'
                          : 'truncate text-slate-700'
                      }
                    >
                      {ct.label}
                    </span>
                  </span>
                  <span className="ml-1 shrink-0 text-[11px] font-medium text-slate-500">
                    ({ct.count})
                  </span>
                </label>
              );
            })}
          </div>
        </FacetAccordion>
      ) : null}

      {/* 2b. Free Consultation / Report Review Quick Facet */}
      <FacetAccordion
        title="Consultation Options"
        count={freeConsultOnly ? 1 : 0}
      >
        <label className="flex cursor-pointer items-center justify-between rounded-xl border bg-emerald-50/60 px-3 py-2 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-50">
          <span className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={freeConsultOnly}
              onChange={(e) => setFreeConsultOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-600"
            />
            <span>Free Consult / Report Review</span>
          </span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-800">
            {facets?.freeConsultCount ?? 0}
          </span>
        </label>
      </FacetAccordion>

      {/* 2b. Hospital Type (Allopathic, Ayurveda, Yoga & Naturopathy, Homoeopathy, Oncology, Eye, Govt.) */}
      {(facets?.hospitalTypes?.length ?? 0) > 0 ? (
        <FacetAccordion
          title="Hospital Type"
          count={selectedTypes.length}
        >
          <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
            {facets?.hospitalTypes?.map((ht) => {
              const checked = selectedTypes.includes(ht.value);
              return (
                <label
                  key={ht.value}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedTypes((prev) =>
                          toggleInList(prev, ht.value),
                        )
                      }
                      className="h-3.5 w-3.5 accent-[var(--cms-primary)]"
                    />
                    <span
                      className={
                        checked ? 'font-bold text-slate-900' : 'text-slate-700'
                      }
                    >
                      {ht.label}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    ({ht.count})
                  </span>
                </label>
              );
            })}
          </div>
        </FacetAccordion>
      ) : null}

      {/* 3. Accreditation (CollegeDekho-style Approval/Ownership equivalent) */}
      {(facets?.accreditations?.length ?? 0) > 0 ? (
        <FacetAccordion
          title="Accreditation"
          count={selectedAccs.length}
        >
          <div className="space-y-1.5">
            {facets?.accreditations.map((acc) => {
              const checked = selectedAccs.includes(acc.value);
              return (
                <label
                  key={acc.value}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedAccs((prev) => toggleInList(prev, acc.value))
                      }
                      className="h-3.5 w-3.5 accent-[var(--cms-primary)]"
                    />
                    <span
                      className={
                        checked ? 'font-bold text-slate-900' : 'text-slate-700'
                      }
                    >
                      {acc.label}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    ({acc.count})
                  </span>
                </label>
              );
            })}
          </div>
        </FacetAccordion>
      ) : null}

      {/* 4. Specialty / Department (Searchable Multi-Select Checkboxes!) */}
      {(facets?.specialties?.length ?? 0) > 0 ? (
        <FacetAccordion
          title="Specialty / Department"
          count={selectedSpecs.length}
        >
          <input
            type="text"
            value={specFilterQ}
            onChange={(e) => setSpecFilterQ(e.target.value)}
            placeholder="Search specialty…"
            className="mb-2 w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
            {filteredSpecFacets.map((spec) => {
              const checked = selectedSpecs.includes(spec.value);
              return (
                <label
                  key={spec.value}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedSpecs((prev) =>
                          toggleInList(prev, spec.value),
                        )
                      }
                      className="h-3.5 w-3.5 accent-[var(--cms-primary)]"
                    />
                    <span
                      className={
                        checked ? 'font-bold text-slate-900' : 'text-slate-700'
                      }
                    >
                      {spec.label}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    ({spec.count})
                  </span>
                </label>
              );
            })}
          </div>
        </FacetAccordion>
      ) : null}

      {/* 5. State / Province (Searchable Multi-Select Checkboxes!) */}
      {(facets?.states?.length ?? 0) > 0 ? (
        <FacetAccordion
          title={t.directory.stateLabel}
          count={selectedStates.length}
        >
          <input
            type="text"
            value={stateFilterQ}
            onChange={(e) => setStateFilterQ(e.target.value)}
            placeholder="Search state…"
            className="mb-2 w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
            {filteredStateFacets.map((st) => {
              const checked = selectedStates.includes(st.value);
              return (
                <label
                  key={st.value}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedStates((prev) =>
                          toggleInList(prev, st.value),
                        )
                      }
                      className="h-3.5 w-3.5 accent-[var(--cms-primary)]"
                    />
                    <span
                      className={
                        checked ? 'font-bold text-slate-900' : 'text-slate-700'
                      }
                    >
                      {st.label}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    ({st.count})
                  </span>
                </label>
              );
            })}
          </div>
        </FacetAccordion>
      ) : null}

      {/* 6. City (Searchable Multi-Select Checkboxes!) */}
      {(facets?.cities?.length ?? 0) > 0 ? (
        <FacetAccordion
          title={t.directory.cityLabel}
          count={selectedCities.length}
        >
          <input
            type="text"
            value={cityFilterQ}
            onChange={(e) => setCityFilterQ(e.target.value)}
            placeholder="Search city…"
            className="mb-2 w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
            {filteredCityFacets.map((ct) => {
              const checked = selectedCities.includes(ct.value);
              return (
                <label
                  key={ct.value}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedCities((prev) =>
                          toggleInList(prev, ct.value),
                        )
                      }
                      className="h-3.5 w-3.5 accent-[var(--cms-primary)]"
                    />
                    <span
                      className={
                        checked ? 'font-bold text-slate-900' : 'text-slate-700'
                      }
                    >
                      {ct.label}
                    </span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    ({ct.count})
                  </span>
                </label>
              );
            })}
          </div>
        </FacetAccordion>
      ) : null}

      {/* 7. Minimum Rating */}
      <FacetAccordion
        title={t.directory.ratingLabel}
        count={minRating ? 1 : 0}
      >
        <div className="flex flex-wrap gap-1.5">
          {[
            { v: '', l: t.directory.anyRating },
            { v: '4', l: '4★+' },
            { v: '3', l: '3★+' },
            { v: '2', l: '2★+' },
          ].map((opt) => (
            <button
              key={opt.v || 'all'}
              type="button"
              onClick={() => setMinRating(opt.v)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                minRating === opt.v
                  ? 'border-[var(--cms-primary)] bg-[var(--cms-primary)] text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
              style={
                minRating === opt.v
                  ? undefined
                  : { borderColor: 'var(--cms-border)' }
              }
            >
              {opt.l}
            </button>
          ))}
        </div>
      </FacetAccordion>

      {/* 8. Experience */}
      <FacetAccordion
        title={t.directory.experienceLabel}
        count={expBand ? 1 : 0}
        defaultOpen={false}
      >
        <div className="space-y-1">
          {experienceBands.map((band) => (
            <label
              key={band.value || 'any'}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-slate-50"
            >
              <input
                type="radio"
                name="facet-exp"
                checked={expBand === band.value}
                onChange={() => setExpBand(band.value)}
                className="accent-[var(--cms-primary)]"
              />
              <span>{band.label}</span>
            </label>
          ))}
        </div>
      </FacetAccordion>

      {/* 9. Global Country / District Dropdowns (250 countries) */}
      <FacetAccordion
        title="Country & District"
        count={countryId || stateId || districtId || cityId ? 1 : 0}
        defaultOpen={false}
      >
        <div className="space-y-2.5">
          <SearchableSelect
            label={t.directory.countryLabel}
            placeholder={t.directory.anyCountry}
            value={countryIso2}
            options={countries.map((c) => {
              const locName = c.displayName || c.name;
              return {
                value: c.iso2,
                label: c.phoneCode ? `${locName} (+${c.phoneCode})` : locName,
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
              stateId ? t.directory.anyDistrict : t.directory.selectStateFirst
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
          <input
            value={cityText}
            onChange={(e) => {
              setCityText(e.target.value);
              if (e.target.value) setCityId('');
            }}
            placeholder={t.directory.customCityPlaceholder}
            className="w-full rounded-xl border px-3 py-1.5 text-xs"
            style={{ borderColor: 'var(--cms-border)' }}
          />
        </div>
      </FacetAccordion>
    </div>
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Compact Hero Search Header (CollegeDekho-style!) */}
      <section
        className="rounded-3xl border bg-white p-6 shadow-sm sm:p-8"
        style={{ borderColor: 'var(--cms-border)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--cms-tint)',
                  color: 'var(--cms-primary-dark)',
                }}
              >
                {t.nav.findCare}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-[11px] font-semibold text-emerald-800">
                Full Details Open · No Login Needed
              </span>
            </div>
            <h1 className="cms-heading mt-2.5 text-2xl font-bold sm:text-4xl">
              {localizedHeadingQuery
                ? t.directory.searchResultsFor.replace(
                    '{query}',
                    localizedHeadingQuery,
                  )
                : role
                  ? `${localizedRoleLabel(
                      role,
                      roles.find((r) => r.code === role)?.label,
                    )} — ${t.directory.title}`
                  : t.directory.title}
            </h1>
            <p
              className="mt-2 text-sm leading-relaxed sm:text-base"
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

        {/* Instant Keyword Bar + Quick Role Tabs with Live Counts */}
        <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.directory.keywordPlaceholder}
            className="h-12 flex-1 rounded-2xl border bg-slate-50/50 px-4 text-sm outline-none transition focus:border-[var(--cms-primary)] focus:bg-white focus:ring-2 focus:ring-[var(--cms-primary)]/15"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <button
            type="submit"
            className="h-12 shrink-0 rounded-2xl px-7 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
            style={{ backgroundColor: 'var(--cms-primary)' }}
          >
            {t.directory.searchBtn}
          </button>
        </form>

        {/* Top Quick Role Pills */}
        {roles.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setRole('');
                router.push(buildCleanDirectoryUrl(q, ''), { scroll: false });
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                !role ? 'text-white shadow-sm' : 'border bg-white text-slate-700 hover:bg-slate-50'
              }`}
              style={{
                backgroundColor: !role ? 'var(--cms-primary)' : undefined,
                borderColor: !role ? 'transparent' : 'var(--cms-border)',
              }}
            >
              {t.directory.allRoles}
            </button>
            {roles.map((r) => {
              const cnt = roleCountMap.get(r.code);
              return (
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
                    role === r.code
                      ? 'text-white shadow-sm'
                      : 'border bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                  style={{
                    backgroundColor:
                      role === r.code ? 'var(--cms-primary)' : undefined,
                    borderColor:
                      role === r.code ? 'transparent' : 'var(--cms-border)',
                  }}
                >
                  {localizedRoleLabel(r.code, r.label)}
                  {cnt !== undefined ? ` (${cnt})` : ''}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setFreeConsultOnly((p) => !p)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                freeConsultOnly
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              Free Consult / Review
              {facets?.freeConsultCount
                ? ` (${facets.freeConsultCount})`
                : ''}
            </button>
          </div>
        ) : null}
      </section>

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
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* LEFT STICKY FACET SIDEBAR (CollegeDekho Pattern!) */}
          <aside className="hidden lg:col-span-3 lg:block">
            <div
              className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-3xl border bg-white p-5 shadow-sm"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              {sidebarContent}
            </div>
          </aside>

          {/* Mobile Filters Drawer */}
          {mobileFiltersOpen ? (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-slate-900/50"
                onClick={() => setMobileFiltersOpen(false)}
              />
              <div className="relative z-10 h-full w-80 max-w-[90vw] overflow-y-auto bg-white p-5 shadow-2xl">
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    className="rounded-full border px-3 py-1 text-xs font-semibold"
                  >
                    Done ✕
                  </button>
                </div>
                {sidebarContent}
              </div>
            </div>
          ) : null}

          {/* RIGHT ORGANIZED RESULTS COLUMN */}
          <div className="min-w-0 lg:col-span-9">
            {/* Results Toolbar + Sort + Active Filter Chips */}
            <div
              className="rounded-2xl border bg-white px-4 py-3.5 shadow-xs"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="rounded-full border px-3.5 py-1.5 text-xs font-bold lg:hidden"
                    style={{
                      borderColor: 'var(--cms-primary)',
                      color: 'var(--cms-primary-dark)',
                    }}
                  >
                    Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                  </button>
                  <p className="text-sm font-semibold text-slate-900">
                    {loading
                      ? 'Searching…'
                      : t.directory.profilesFound.replace(
                          '{count}',
                          String(results?.total ?? 0),
                        )}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="dir-sort"
                    className="text-xs font-medium"
                    style={{ color: 'var(--cms-muted)' }}
                  >
                    {t.directory.sortLabel}:
                  </label>
                  <select
                    id="dir-sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="rounded-xl border bg-white px-3 py-1.5 text-xs font-semibold outline-none"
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
              </div>

              {/* Active Filter Chips Bar */}
              {activeFilterCount > 0 || q.trim() ? (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-2.5" style={{ borderColor: 'var(--cms-border)' }}>
                  {role ? (
                    <button
                      type="button"
                      onClick={() => {
                        setRole('');
                        router.push(
                          buildCleanDirectoryUrl(q, '', selectedCountries),
                          { scroll: false },
                        );
                      }}
                      className="rounded-full bg-teal-100 px-2.5 py-1 text-[11px] font-semibold text-teal-950 hover:bg-teal-200"
                    >
                      {localizedRoleLabel(
                        role,
                        roles.find((r) => r.code === role)?.label,
                      )}{' '}
                      ×
                    </button>
                  ) : null}
                  {q.trim() ? (
                    <button
                      type="button"
                      onClick={() => {
                        setQ('');
                        router.push(buildCleanDirectoryUrl('', role), { scroll: false });
                      }}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-200"
                    >
                      “{q.trim()}” ×
                    </button>
                  ) : null}
                  {freeConsultOnly ? (
                    <button
                      type="button"
                      onClick={() => setFreeConsultOnly(false)}
                      className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-900"
                    >
                      Free Consult / Review ×
                    </button>
                  ) : null}
                  {selectedTypes.map((ht) => (
                    <button
                      key={`ht-${ht}`}
                      type="button"
                      onClick={() =>
                        setSelectedTypes((p) => p.filter((x) => x !== ht))
                      }
                      className="rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-semibold text-purple-900"
                    >
                      {ht} ×
                    </button>
                  ))}
                  {selectedAccs.map((a) => (
                    <button
                      key={`acc-${a}`}
                      type="button"
                      onClick={() =>
                        setSelectedAccs((p) => p.filter((x) => x !== a))
                      }
                      className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-900"
                    >
                      {a} ×
                    </button>
                  ))}
                  {selectedCountries.map((iso) => {
                    const meta = (facets?.countries ?? []).find(
                      (c) => c.value === iso,
                    );
                    return (
                      <button
                        key={`co-${iso}`}
                        type="button"
                        onClick={() => {
                          const nextList = selectedCountries.filter(
                            (x) => x !== iso,
                          );
                          setSelectedCountries(nextList);
                          router.push(
                            buildCleanDirectoryUrl(q, role, nextList),
                            { scroll: false },
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-900"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            meta?.flag ||
                            `/images/flags/${iso.toLowerCase()}.svg`
                          }
                          alt=""
                          className="h-2.5 w-3.5 rounded-[2px] object-cover"
                        />
                        {meta?.label || iso} ×
                      </button>
                    );
                  })}
                  {selectedSpecs.map((s) => (
                    <button
                      key={`spec-${s}`}
                      type="button"
                      onClick={() =>
                        setSelectedSpecs((p) => p.filter((x) => x !== s))
                      }
                      className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-900"
                    >
                      {s} ×
                    </button>
                  ))}
                  {selectedStates.map((s) => (
                    <button
                      key={`st-${s}`}
                      type="button"
                      onClick={() =>
                        setSelectedStates((p) => p.filter((x) => x !== s))
                      }
                      className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-900"
                    >
                      {s} ×
                    </button>
                  ))}
                  {selectedCities.map((c) => (
                    <button
                      key={`ct-${c}`}
                      type="button"
                      onClick={() =>
                        setSelectedCities((p) => p.filter((x) => x !== c))
                      }
                      className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-900"
                    >
                      {c} ×
                    </button>
                  ))}
                  {minRating ? (
                    <button
                      type="button"
                      onClick={() => setMinRating('')}
                      className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900"
                    >
                      {minRating}★+ ×
                    </button>
                  ) : null}
                  {expBand ? (
                    <button
                      type="button"
                      onClick={() => setExpBand('')}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800"
                    >
                      {expBand} yrs ×
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="ml-1 text-[11px] font-bold underline"
                    style={{ color: 'var(--cms-primary)' }}
                  >
                    {t.directory.clearFilters}
                  </button>
                </div>
              ) : null}
            </div>

            {error ? (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            {/* Unified Database CMS Page & Guide Matches */}
            {!loading && q.trim() && cmsMatches.length > 0 ? (
              <section
                className="mt-5 rounded-3xl border bg-white p-5 shadow-xs"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                <h2
                  className="text-sm font-bold"
                  style={{ color: 'var(--cms-primary-dark)' }}
                >
                  {t.directory.cmsMatchesTitle.replace('{query}', q.trim())}
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {cmsMatches.slice(0, 4).map((m) => (
                    <Link
                      key={m.sectionId}
                      href={href(m.href)}
                      className="flex flex-col justify-between rounded-2xl border p-3.5 transition hover:border-[var(--cms-primary)] hover:bg-slate-50/70"
                      style={{ borderColor: 'var(--cms-border)' }}
                    >
                      <div>
                        <span
                          className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: 'var(--cms-tint)',
                            color: 'var(--cms-primary-dark)',
                          }}
                        >
                          {m.pageTitle}
                        </span>
                        <h3 className="mt-1 text-xs font-bold">
                          {m.sectionTitle}
                        </h3>
                        <p
                          className="mt-1 line-clamp-2 text-[11px] leading-relaxed"
                          style={{ color: 'var(--cms-muted)' }}
                        >
                          {m.snippet}
                        </p>
                      </div>
                      <span
                        className="mt-2 text-[11px] font-semibold"
                        style={{ color: 'var(--cms-primary)' }}
                      >
                        {t.directory.openSectionBtn}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {/* ORGANIZED LISTING CARDS (CollegeDekho-style horizontal cards for Hospitals!) */}
            {!loading && results && results.items.length === 0 ? (
              <div
                className="mt-6 rounded-3xl border border-dashed bg-white p-12 text-center"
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
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 rounded-full px-5 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--cms-primary)' }}
                >
                  {t.directory.clearFilters}
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {(results?.items ?? []).map((item) => {
                  const locParts = [
                    item.location?.city,
                    item.location?.state,
                    item.location?.country,
                  ].filter(Boolean);
                  const dedupLoc = locParts.filter(
                    (p, i) => i === 0 || p !== locParts[i - 1],
                  );
                  const locText = dedupLoc.join(', ');
                  const imgSrc = resolveProfileImageSrc(
                    item.avatarKey,
                    item.hospitalMeta?.imageUrl,
                  );
                  const isCampus = isCampusPhotoSrc(imgSrc);
                  const isHospital = Boolean(item.isHospital || item.role === 'HOSPITAL');
                  const safeWeb = safeExternalUrl(item.hospitalMeta?.website);
                  const specialtyChips = (item.primarySpecialty || '')
                    .split(/,|&/)
                    .map((s) => s.trim())
                    .filter((s) => s.length > 2)
                    .slice(0, 5);
                  const openFullWithoutLogin = Boolean(
                    isHospital && item.publicFullDetails,
                  );

                  if (isHospital) {
                    return (
                      <article
                        key={item.id}
                        className={`overflow-hidden rounded-3xl border bg-white shadow-sm transition hover:border-[var(--cms-primary)] hover:shadow-md ${
                          item.isFeatured ? 'ring-1 ring-amber-400/70' : ''
                        }`}
                        style={{ borderColor: 'var(--cms-border)' }}
                      >
                        <div className="grid md:grid-cols-12">
                          {/* Campus Picture Column */}
                          <Link
                            href={href(`/directory/${item.slug || item.id}`)}
                            className="relative block h-48 overflow-hidden bg-slate-100 md:col-span-4 md:h-auto md:min-h-[220px]"
                          >
                            {imgSrc ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={imgSrc}
                                alt={item.displayName || 'Hospital campus'}
                                className={`h-full w-full transition duration-300 hover:scale-105 ${
                                  isCampus ? 'object-cover' : 'object-contain p-8'
                                }`}
                              />
                            ) : (
                              <div
                                className="flex h-full w-full items-center justify-center text-white"
                                style={{ backgroundColor: 'var(--cms-primary)' }}
                              >
                                <span className="text-4xl font-bold">
                                  {(item.displayName || 'H').slice(0, 1)}
                                </span>
                              </div>
                            )}
                            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                              {item.isFeatured ? (
                                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-950 shadow-sm">
                                  ★ {t.home.featuredBadge}
                                </span>
                              ) : null}
                              {item.hospitalMeta?.hasFreeOption ? (
                                <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                                  Free Review / Consult
                                </span>
                              ) : null}
                            </div>
                            {locText ? (
                              <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                                {item.location?.countryIso2 ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={
                                      item.location.countryFlag ||
                                      `/images/flags/${item.location.countryIso2.toLowerCase()}.svg`
                                    }
                                    alt=""
                                    className="h-2.5 w-3.5 rounded-[2px] object-cover"
                                  />
                                ) : null}
                                {locText}
                              </span>
                            ) : null}
                            {(item.hospitalMeta?.photoCount ?? 0) > 1 ? (
                              <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                                📷 {item.hospitalMeta?.photoCount}
                              </span>
                            ) : null}
                          </Link>

                          {/* Details & Stats Column */}
                          <div className="flex flex-col justify-between p-5 md:col-span-8">
                            <div>
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                                      style={{
                                        backgroundColor: 'var(--cms-tint)',
                                        color: 'var(--cms-primary-dark)',
                                      }}
                                    >
                                      {item.roleLabel || 'Hospital'}
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                        item.isVerifiedBadge
                                          ? 'bg-teal-50 text-teal-900 ring-1 ring-teal-200'
                                          : item.listingSource ===
                                              'UNCLAIMED_PUBLIC_REFERENCE'
                                            ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
                                            : 'bg-slate-100 text-slate-700'
                                      }`}
                                    >
                                      {item.isVerifiedBadge
                                        ? 'Document Verified'
                                        : item.listingSource ===
                                            'UNCLAIMED_PUBLIC_REFERENCE'
                                          ? 'Unclaimed · Public Reference'
                                          : t.home.selfDeclaredBadge}
                                    </span>
                                    {item.hospitalType ? (
                                      <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[10px] font-bold text-purple-900">
                                        {item.hospitalType}
                                      </span>
                                    ) : null}
                                    {(item.hospitalMeta?.accreditations ?? []).map(
                                      (acc) => (
                                        <span
                                          key={acc}
                                          className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-900"
                                        >
                                          {acc}
                                        </span>
                                      ),
                                    )}
                                  </div>
                                  <Link href={href(`/directory/${item.slug || item.id}`)}>
                                    <h2 className="mt-1.5 text-xl font-bold leading-snug text-slate-900 hover:text-[var(--cms-primary)] hover:underline">
                                      {item.displayName}
                                    </h2>
                                  </Link>
                                  {item.addressLine1 ? (
                                    <p
                                      className="mt-1 text-xs leading-relaxed"
                                      style={{ color: 'var(--cms-muted)' }}
                                    >
                                      📍 {item.addressLine1}
                                      {item.postalCode ? ` — ${item.postalCode}` : ''}
                                    </p>
                                  ) : null}
                                  {item.shortDescription ? (
                                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-700">
                                      {item.shortDescription}
                                    </p>
                                  ) : null}
                                </div>

                                {item.ratingAvg !== undefined ? (
                                  <div className="shrink-0 rounded-2xl border bg-amber-50/70 px-3 py-1.5 text-right" style={{ borderColor: '#fde68a' }}>
                                    <div className="text-sm font-extrabold text-amber-800">
                                      {item.ratingCount
                                        ? `${item.ratingAvg.toFixed(1)} ★`
                                        : 'New'}
                                    </div>
                                    <div className="text-[10px] font-medium text-amber-900/80">
                                      {item.ratingCount
                                        ? `${item.ratingCount} review${item.ratingCount === 1 ? '' : 's'}`
                                        : 'Open to reviews'}
                                    </div>
                                  </div>
                                ) : null}
                              </div>

                              {/* 4-Column CollegeDekho-Style Key Stats Strip */}
                              <div
                                className="mt-3.5 grid grid-cols-2 gap-2 rounded-2xl border bg-slate-50/70 p-2.5 text-xs sm:grid-cols-4"
                                style={{ borderColor: 'var(--cms-border)' }}
                              >
                                <div>
                                  <p className="text-[10px] font-medium uppercase text-slate-500">
                                    Established
                                  </p>
                                  <p className="font-bold text-slate-900">
                                    {item.hospitalMeta?.yearEstablished || '—'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-medium uppercase text-slate-500">
                                    Capacity
                                  </p>
                                  <p className="font-bold text-slate-900">
                                    {item.hospitalMeta?.bedCount || 'Multi-Speciality'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-medium uppercase text-slate-500">
                                    Phone
                                  </p>
                                  <p className="truncate font-bold text-slate-900">
                                    {item.phoneDisplay || 'View details'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-medium uppercase text-slate-500">
                                    Access
                                  </p>
                                  <p className="font-bold text-emerald-700">
                                    {openFullWithoutLogin
                                      ? 'Public Full Info'
                                      : 'Members'}
                                  </p>
                                </div>
                              </div>

                              {/* Specialty & Treatments Tag Pills */}
                              {(item.treatments?.length ?? 0) > 0 ? (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                  {item.treatments!.slice(0, 5).map((chip) => (
                                    <span
                                      key={chip}
                                      className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                                    >
                                      {chip}
                                    </span>
                                  ))}
                                </div>
                              ) : specialtyChips.length > 0 ? (
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                  {specialtyChips.map((chip) => (
                                    <span
                                      key={chip}
                                      className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                                    >
                                      {chip}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                            </div>

                            {/* Action Row */}
                            <div
                              className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t pt-3.5"
                              style={{ borderColor: 'var(--cms-border)' }}
                            >
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                {item.phoneDisplay ? (
                                  <a
                                    href={`tel:${item.phoneDisplay.replace(/\s+/g, '')}`}
                                    className="rounded-full border bg-white px-3 py-1.5 font-semibold text-slate-800 hover:border-[var(--cms-primary)]"
                                    style={{ borderColor: 'var(--cms-border)' }}
                                  >
                                    Call Desk
                                  </a>
                                ) : null}
                                {item.hospitalMeta?.contactEmail || item.emailDisplay ? (
                                  <a
                                    href={`mailto:${item.hospitalMeta?.contactEmail || item.emailDisplay}`}
                                    className="rounded-full border bg-white px-3 py-1.5 font-semibold text-slate-800 hover:border-[var(--cms-primary)]"
                                    style={{ borderColor: 'var(--cms-border)' }}
                                  >
                                    Email
                                  </a>
                                ) : null}
                                {safeWeb ? (
                                  <a
                                    href={safeWeb}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-full border bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-[var(--cms-primary)]"
                                    style={{ borderColor: 'var(--cms-border)' }}
                                  >
                                    Website ↗
                                  </a>
                                ) : null}
                              </div>

                              <Link
                                href={href(`/directory/${item.slug || item.id}`)}
                                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
                                style={{ backgroundColor: 'var(--cms-primary)' }}
                              >
                                <span>
                                  {openFullWithoutLogin || results?.isMember
                                    ? 'View Complete Details →'
                                    : t.directory.signInForFull}
                                </span>
                              </Link>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  // Non-hospital individual card (privacy-preserving!)
                  return (
                    <article
                      key={item.id}
                      className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-white p-5 shadow-sm transition hover:border-[var(--cms-primary)] hover:shadow-md ${
                        item.isFeatured ? 'ring-1 ring-amber-400/70' : ''
                      }`}
                      style={{ borderColor: 'var(--cms-border)' }}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-4">
                        {imgSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgSrc}
                            alt=""
                            className="h-14 w-14 shrink-0 rounded-full border object-cover"
                            style={{ borderColor: 'var(--cms-border)' }}
                          />
                        ) : (
                          <div
                            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white"
                            style={{ backgroundColor: 'var(--cms-secondary)' }}
                          >
                            {(item.displayName || 'M').slice(0, 1)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap gap-1.5">
                            {item.isFeatured ? (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                                ★ {t.home.featuredBadge}
                              </span>
                            ) : null}
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                item.isVerifiedBadge
                                  ? 'bg-teal-50 text-teal-900'
                                  : item.listingSource ===
                                      'UNCLAIMED_PUBLIC_REFERENCE'
                                    ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.isVerifiedBadge
                                ? 'Document Verified'
                                : item.listingSource ===
                                    'UNCLAIMED_PUBLIC_REFERENCE'
                                  ? 'Unclaimed · Public Reference'
                                  : t.home.selfDeclaredBadge}
                            </span>
                          </div>
                          <Link href={href(`/directory/${item.slug || item.id}`)}>
                            <h2 className="mt-1 text-lg font-bold text-slate-900 hover:underline">
                              {item.displayName}
                            </h2>
                          </Link>
                          {item.profession || item.roleLabel ? (
                            <p
                              className="text-sm font-medium"
                              style={{ color: 'var(--cms-primary)' }}
                            >
                              {item.profession || item.roleLabel}
                            </p>
                          ) : null}
                          {item.shortDescription ? (
                            <p className="mt-1.5 line-clamp-2 max-w-xl text-xs leading-relaxed text-slate-600">
                              {item.shortDescription}
                            </p>
                          ) : null}
                          <div
                            className="mt-1.5 flex flex-wrap items-center gap-3 text-xs"
                            style={{ color: 'var(--cms-muted)' }}
                          >
                            {locText ? (
                              <span className="inline-flex items-center gap-1.5">
                                {item.location?.countryIso2 ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={
                                      item.location.countryFlag ||
                                      `/images/flags/${item.location.countryIso2.toLowerCase()}.svg`
                                    }
                                    alt=""
                                    className="h-3 w-4 rounded-[2px] border border-slate-200 object-cover"
                                  />
                                ) : null}
                                {locText}
                              </span>
                            ) : null}
                            {item.experienceYears !== undefined &&
                            item.experienceYears !== null ? (
                              <span>
                                ·{' '}
                                {t.directory.yrsExperienceCard.replace(
                                  '{years}',
                                  String(item.experienceYears),
                                )}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        {item.ratingAvg !== undefined ? (
                          <StarDisplay
                            rating={item.ratingAvg}
                            count={item.ratingCount}
                          />
                        ) : null}
                        <Link
                          href={href(`/directory/${item.slug || item.id}`)}
                          className="rounded-full px-4 py-1.5 text-xs font-bold text-white transition hover:opacity-95"
                          style={{ backgroundColor: 'var(--cms-primary)' }}
                        >
                          View Complete Details →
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
          </div>
        </div>
      )}
    </main>
  );
}
