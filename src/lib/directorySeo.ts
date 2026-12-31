/**
 * Clean, memorable, SEO-friendly directory URL mapping for PurnaCare.
 *
 * Examples:
 *  - /en/directory?role=DOCTOR                   -> /en/directory/doctors
 *  - /en/directory?role=HOSPITAL                 -> /en/directory/hospitals
 *  - /en/directory?role=NURSE                    -> /en/directory/nurses
 *  - /en/directory?role=CAREGIVER                -> /en/directory/caregivers
 *  - /en/directory?role=PHYSIOTHERAPIST          -> /en/directory/physiotherapists
 *  - /en/directory?role=HOSPITAL&country=IN      -> /en/directory/hospitals/india
 *  - /en/directory/ENT?role=HOSPITAL&country=IN  -> /en/directory/hospitals/india/ENT
 *  - /en/directory/Cardiology?role=DOCTOR        -> /en/directory/doctors/Cardiology
 *  - /en/directory?country=NG                    -> /en/directory/country/nigeria
 */

export const ROLE_CODE_TO_SEO_SLUG: Record<string, string> = {
  DOCTOR: 'doctors',
  HOSPITAL: 'hospitals',
  NURSE: 'nurses',
  CAREGIVER: 'caregivers',
  PHYSIOTHERAPIST: 'physiotherapists',
  MEDICAL_TOURISM_FACILITATOR: 'care-coordinators',
  TRAVEL_AGENCY: 'travel-agencies',
  HOTEL: 'recovery-stays',
  AMBULANCE: 'ambulance-services',
  VOLUNTEER: 'volunteers',
};

const ROLE_ALIAS_TO_CODE: Record<string, string> = {
  doctor: 'DOCTOR',
  doctors: 'DOCTOR',
  specialist: 'DOCTOR',
  specialists: 'DOCTOR',

  hospital: 'HOSPITAL',
  hospitals: 'HOSPITAL',

  nurse: 'NURSE',
  nurses: 'NURSE',
  'registered-nurses': 'NURSE',

  caregiver: 'CAREGIVER',
  caregivers: 'CAREGIVER',
  'elderly-caregivers': 'CAREGIVER',

  physiotherapist: 'PHYSIOTHERAPIST',
  physiotherapists: 'PHYSIOTHERAPIST',
  physiotherapy: 'PHYSIOTHERAPIST',

  'care-coordinator': 'MEDICAL_TOURISM_FACILITATOR',
  'care-coordinators': 'MEDICAL_TOURISM_FACILITATOR',
  medical_tourism_facilitator: 'MEDICAL_TOURISM_FACILITATOR',

  'travel-agency': 'TRAVEL_AGENCY',
  'travel-agencies': 'TRAVEL_AGENCY',
  travel_agency: 'TRAVEL_AGENCY',

  hotel: 'HOTEL',
  hotels: 'HOTEL',
  'recovery-stay': 'HOTEL',
  'recovery-stays': 'HOTEL',

  ambulance: 'AMBULANCE',
  'ambulance-services': 'AMBULANCE',

  volunteer: 'VOLUNTEER',
  volunteers: 'VOLUNTEER',
};

export const COUNTRY_ISO2_TO_SEO_SLUG: Record<string, string> = {
  AE: 'united-arab-emirates',
  AT: 'austria',
  AU: 'australia',
  BD: 'bangladesh',
  BE: 'belgium',
  CA: 'canada',
  CH: 'switzerland',
  CI: 'ivory-coast',
  CM: 'cameroon',
  CN: 'china',
  CZ: 'czech-republic',
  DE: 'germany',
  DK: 'denmark',
  DZ: 'algeria',
  EG: 'egypt',
  ES: 'spain',
  ET: 'ethiopia',
  FR: 'france',
  GB: 'united-kingdom',
  GH: 'ghana',
  IN: 'india',
  IT: 'italy',
  JP: 'japan',
  KE: 'kenya',
  KR: 'south-korea',
  MA: 'morocco',
  MU: 'mauritius',
  MY: 'malaysia',
  NG: 'nigeria',
  NL: 'netherlands',
  NO: 'norway',
  NP: 'nepal',
  PL: 'poland',
  PT: 'portugal',
  RU: 'russia',
  RW: 'rwanda',
  SA: 'saudi-arabia',
  SE: 'sweden',
  SG: 'singapore',
  SN: 'senegal',
  TH: 'thailand',
  TN: 'tunisia',
  TR: 'turkey',
  TW: 'taiwan',
  TZ: 'tanzania',
  UG: 'uganda',
  US: 'united-states',
  ZA: 'south-africa',
  ZM: 'zambia',
};

const COUNTRY_ALIAS_TO_ISO2: Record<string, string> = (() => {
  const map: Record<string, string> = {
    usa: 'US',
    america: 'US',
    uk: 'GB',
    britain: 'GB',
    england: 'GB',
    uae: 'AE',
    korea: 'KR',
  };
  for (const [iso2, slug] of Object.entries(COUNTRY_ISO2_TO_SEO_SLUG)) {
    map[slug.toLowerCase()] = iso2;
    map[iso2.toLowerCase()] = iso2;
  }
  return map;
})();

export function roleCodeToSeoSlug(roleCode?: string | null): string | null {
  if (!roleCode) return null;
  const upper = roleCode.trim().toUpperCase();
  if (ROLE_CODE_TO_SEO_SLUG[upper]) {
    return ROLE_CODE_TO_SEO_SLUG[upper];
  }
  const fromAlias = ROLE_ALIAS_TO_CODE[roleCode.trim().toLowerCase()];
  return fromAlias ? ROLE_CODE_TO_SEO_SLUG[fromAlias] ?? null : null;
}

export function parseRoleSeoSlug(
  segment?: string | null,
): { roleCode: string; canonicalSlug: string } | null {
  if (!segment) return null;
  let clean = segment.trim();
  try {
    clean = decodeURIComponent(clean).trim();
  } catch {
    // keep raw
  }
  const lower = clean.toLowerCase();
  const code =
    ROLE_ALIAS_TO_CODE[lower] ||
    (ROLE_CODE_TO_SEO_SLUG[clean.toUpperCase()] ? clean.toUpperCase() : null);
  if (!code) return null;
  const canonicalSlug = ROLE_CODE_TO_SEO_SLUG[code];
  return canonicalSlug ? { roleCode: code, canonicalSlug } : null;
}

export function countryIso2ToSeoSlug(iso2?: string | null): string | null {
  if (!iso2) return null;
  return COUNTRY_ISO2_TO_SEO_SLUG[iso2.trim().toUpperCase()] ?? null;
}

export function parseCountrySeoSlug(
  segment?: string | null,
): { iso2: string; canonicalSlug: string } | null {
  if (!segment) return null;
  let clean = segment.trim();
  try {
    clean = decodeURIComponent(clean).trim();
  } catch {
    // keep raw
  }
  const iso2 = COUNTRY_ALIAS_TO_ISO2[clean.toLowerCase()];
  if (!iso2) return null;
  const canonicalSlug = COUNTRY_ISO2_TO_SEO_SLUG[iso2];
  return canonicalSlug ? { iso2, canonicalSlug } : null;
}

function decodeSlugParts(parts: string[]): string {
  return parts
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    .join(' ')
    .trim();
}

export function buildDirectorySeoPath(opts: {
  role?: string | null;
  countries?: string[] | null;
  query?: string | null;
}): string {
  const roleSlug = roleCodeToSeoSlug(opts.role);
  const countries = (opts.countries ?? [])
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  const singleCountrySlug =
    countries.length === 1 ? countryIso2ToSeoSlug(countries[0]) : null;
  const multiCountries =
    countries.length > 1 || (countries.length === 1 && !singleCountrySlug)
      ? countries
      : [];
  const trimmedQ = (opts.query ?? '').trim();

  let path = '/directory';

  if (roleSlug) {
    path = `/directory/${roleSlug}`;
    if (singleCountrySlug) {
      path += `/${singleCountrySlug}`;
    }
    if (trimmedQ) {
      path += `/${encodeURIComponent(trimmedQ)}`;
    }
  } else if (singleCountrySlug) {
    path = `/directory/country/${singleCountrySlug}`;
    if (trimmedQ) {
      path += `/${encodeURIComponent(trimmedQ)}`;
    }
  } else if (trimmedQ) {
    path = `/directory/${encodeURIComponent(trimmedQ)}`;
  }

  if (multiCountries.length > 0) {
    return `${path}?country=${encodeURIComponent(multiCountries.join(','))}`;
  }
  return path;
}

export type ParsedDirectoryFilterRoute = {
  role: string;
  countries: string[];
  query: string;
  canonicalPath: string;
  needsCanonicalRedirect: boolean;
};

export function parseDirectorySeoSegments(
  slug: string[],
): ParsedDirectoryFilterRoute | null {
  if (!slug || slug.length === 0) return null;

  // Pattern A: /directory/<roleSlug>[/<countrySlug>][/<query...>]
  const parsedRole = parseRoleSeoSlug(slug[0]);
  if (parsedRole) {
    let countries: string[] = [];
    let query = '';
    if (slug.length >= 2) {
      const maybeCountry = parseCountrySeoSlug(slug[1]);
      if (maybeCountry) {
        countries = [maybeCountry.iso2];
        query = decodeSlugParts(slug.slice(2));
      } else {
        query = decodeSlugParts(slug.slice(1));
      }
    }
    const canonicalPath = buildDirectorySeoPath({
      role: parsedRole.roleCode,
      countries,
      query,
    });
    const currentRawPath = `/directory/${slug
      .map((s) => encodeURIComponent(decodeSlugParts([s])))
      .join('/')}`;
    return {
      role: parsedRole.roleCode,
      countries,
      query,
      canonicalPath,
      needsCanonicalRedirect:
        slug[0] !== parsedRole.canonicalSlug ||
        (countries.length === 1 &&
          slug[1]?.toLowerCase() !==
            countryIso2ToSeoSlug(countries[0])?.toLowerCase()) ||
        currentRawPath.toLowerCase() !== canonicalPath.toLowerCase(),
    };
  }

  // Pattern B: /directory/country/<countrySlug>[/<query...>]
  if (slug[0].toLowerCase() === 'country' && slug.length >= 2) {
    const parsedCountry = parseCountrySeoSlug(slug[1]);
    if (parsedCountry) {
      const query = decodeSlugParts(slug.slice(2));
      const canonicalPath = buildDirectorySeoPath({
        countries: [parsedCountry.iso2],
        query,
      });
      return {
        role: '',
        countries: [parsedCountry.iso2],
        query,
        canonicalPath,
        needsCanonicalRedirect: slug[1] !== parsedCountry.canonicalSlug,
      };
    }
  }

  return null;
}
