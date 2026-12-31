import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import {
  buildHreflangAlternates,
  getDictionary,
  isSupportedLocale,
  localePath,
} from '@/lib/i18n';
import {
  countryIso2ToSeoSlug,
  parseDirectorySeoSegments,
  ParsedDirectoryFilterRoute,
} from '@/lib/directorySeo';
import { DirectorySearchView } from '@/components/directory/DirectorySearchView';
import { DirectoryProfileView } from '@/components/directory/DirectoryProfileView';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
).replace(/\/$/, '');

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_SHAPE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)+$/i;

type ProfileLookup = {
  id: string;
  slug?: string;
  displayName?: string;
  shortDescription?: string | null;
  profession?: string;
  role?: string | null;
  hospitalType?: string | null;
  website?: string | null;
  phoneDisplay?: string | null;
  emailDisplay?: string | null;
  avatarKey?: string | null;
  ratingAvg?: number;
  ratingCount?: number;
  location?: {
    city?: string | null;
    state?: string | null;
    country?: string | null;
    addressLine1?: string | null;
    postalCode?: string | null;
  };
};

async function fetchProfileSummary(
  idOrSlug: string,
  locale: string,
): Promise<ProfileLookup | null> {
  try {
    const res = await fetch(
      `${API_URL}/directory/profiles/${encodeURIComponent(idOrSlug)}?lang=${encodeURIComponent(locale)}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { profile?: ProfileLookup };
    return json.profile ?? null;
  } catch {
    return null;
  }
}

function formatCountryDisplayFromIso(iso2: string): string {
  const slug = countryIso2ToSeoSlug(iso2);
  if (!slug) return iso2;
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

async function resolveSlugIntent(
  slug: string[],
  locale: string,
): Promise<
  | { kind: 'filter'; filter: ParsedDirectoryFilterRoute }
  | { kind: 'profile'; idOrSlug: string; profile: ProfileLookup | null }
  | { kind: 'search'; query: string }
> {
  // 1. Clean SEO Role / Country filter paths (/directory/doctors, /directory/hospitals/india, etc.)
  const parsedFilter = parseDirectorySeoSegments(slug);
  if (parsedFilter) {
    return { kind: 'filter', filter: parsedFilter };
  }

  // 2. UUID or explicit /directory/profile/:uuid
  if (slug.length === 1 && UUID_RE.test(slug[0])) {
    const profile = await fetchProfileSummary(slug[0], locale);
    return { kind: 'profile', idOrSlug: slug[0], profile };
  }
  if (slug.length === 2 && slug[0] === 'profile' && UUID_RE.test(slug[1])) {
    const profile = await fetchProfileSummary(slug[1], locale);
    return { kind: 'profile', idOrSlug: slug[1], profile };
  }

  // 3. Memorable hospital / provider profile SEO slug (/directory/artemis-hospital-gurugram)
  if (slug.length === 1 && SLUG_SHAPE_RE.test(slug[0])) {
    const profile = await fetchProfileSummary(slug[0], locale);
    if (profile) {
      return { kind: 'profile', idOrSlug: slug[0], profile };
    }
  }

  // 4. Clean keyword / city / specialty path (/directory/Cardiology, /directory/New%20Delhi)
  const decoded = slug
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    .join(' ')
    .trim();
  return { kind: 'search', query: decoded };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const dict = getDictionary(locale);
  const intent = await resolveSlugIntent(slug, locale);

  if (intent.kind === 'filter') {
    const { role, countries, query, canonicalPath } = intent.filter;
    const roleKey = role as keyof typeof dict.roles;
    const roleLabel = role ? dict.roles[roleKey] || role : '';
    const countryLabel =
      countries.length === 1 ? formatCountryDisplayFromIso(countries[0]) : '';
    const parts = [roleLabel, query, countryLabel].filter(Boolean);
    const subject = parts.join(' · ') || dict.directory.title;
    const title = `${subject} — ${dict.directory.title} | PurnaCare`;
    const description = dict.directory.subtitle;
    return {
      title,
      description,
      alternates: buildHreflangAlternates(locale, canonicalPath),
      openGraph: {
        title,
        description,
        type: 'website',
      },
    };
  }

  if (intent.kind === 'profile') {
    const p = intent.profile;
    const canonicalSlug = p?.slug || intent.idOrSlug;
    const locParts = [
      p?.location?.city,
      p?.location?.state,
      p?.location?.country,
    ]
      .filter(Boolean)
      .join(', ');
    const title = p?.displayName
      ? `${p.displayName}${locParts ? ` — ${locParts}` : ''} | PurnaCare`
      : `${dict.directory.title} — PurnaCare`;
    const description =
      p?.shortDescription ||
      (p?.displayName
        ? `${p.displayName}${locParts ? ` in ${locParts}` : ''}. View specialties, treatments, photos, ratings, official website, and send direct enquiries on PurnaCare.`
        : dict.directory.subtitle);
    const ogImg =
      p?.avatarKey &&
      (p.avatarKey.startsWith('http') || p.avatarKey.startsWith('/images/'))
        ? p.avatarKey.startsWith('http')
          ? p.avatarKey
          : `${SITE_URL}${p.avatarKey}`
        : undefined;
    return {
      title,
      description,
      alternates: buildHreflangAlternates(
        locale,
        `/directory/${encodeURIComponent(canonicalSlug)}`,
      ),
      openGraph: {
        title,
        description,
        type: 'website',
        ...(ogImg ? { images: [ogImg] } : {}),
      },
    };
  }

  return {
    title: `${dict.directory.searchResultsFor.replace(
      '{query}',
      intent.query,
    )} — PurnaCare`,
    description: dict.directory.subtitle,
    alternates: buildHreflangAlternates(
      locale,
      `/directory/${encodeURIComponent(intent.query)}`,
    ),
  };
}

export default async function LocalizedDirectoryCatchAllPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const intent = await resolveSlugIntent(slug, locale);

  if (intent.kind === 'filter') {
    if (intent.filter.needsCanonicalRedirect) {
      permanentRedirect(localePath(locale, intent.filter.canonicalPath));
    }
    return (
      <DirectorySearchView
        initialRole={intent.filter.role}
        initialCountries={intent.filter.countries}
        initialPathQuery={intent.filter.query}
      />
    );
  }

  if (intent.kind === 'profile') {
    const p = intent.profile;
    // Permanently redirect legacy UUID URLs to memorable SEO slug URLs (HTTP 308)
    if (
      p?.slug &&
      p.slug.toLowerCase() !== intent.idOrSlug.toLowerCase() &&
      UUID_RE.test(intent.idOrSlug)
    ) {
      permanentRedirect(localePath(locale, `/directory/${p.slug}`));
    }

    const jsonLd = p?.displayName
      ? {
          '@context': 'https://schema.org',
          '@type': p.role === 'HOSPITAL' ? 'Hospital' : 'MedicalOrganization',
          name: p.displayName,
          description: p.shortDescription || undefined,
          url: `${SITE_URL}${localePath(locale, `/directory/${p.slug || p.id}`)}`,
          ...(p.website ? { sameAs: [p.website] } : {}),
          ...(p.phoneDisplay ? { telephone: p.phoneDisplay } : {}),
          ...(p.avatarKey && p.avatarKey.startsWith('/images/')
            ? { image: `${SITE_URL}${p.avatarKey}` }
            : {}),
          ...(p.location?.city || p.location?.country
            ? {
                address: {
                  '@type': 'PostalAddress',
                  streetAddress: p.location.addressLine1 || undefined,
                  addressLocality: p.location.city || undefined,
                  addressRegion: p.location.state || undefined,
                  postalCode: p.location.postalCode || undefined,
                  addressCountry: p.location.country || undefined,
                },
              }
            : {}),
          ...(p.ratingCount && p.ratingCount > 0 && p.ratingAvg
            ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: p.ratingAvg,
                  reviewCount: p.ratingCount,
                },
              }
            : {}),
        }
      : null;

    return (
      <>
        {jsonLd ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        ) : null}
        <DirectoryProfileView profileIdProp={p?.slug || intent.idOrSlug} />
      </>
    );
  }

  return <DirectorySearchView initialPathQuery={intent.query} />;
}
