import { NextRequest, NextResponse } from 'next/server';
import {
  buildDirectorySeoPath,
  countryIso2ToSeoSlug,
  parseDirectorySeoSegments,
  parseRoleSeoSlug,
} from '@/lib/directorySeo';

const SUPPORTED_LOCALES = new Set([
  'en',
  'cn',
  'fr',
  'de',
  'es',
  'nl',
  'ar',
  'hi',
  'sv',
]);
const DEFAULT_LOCALE = 'en';

/**
 * Canonicalizes legacy query-parameter directory URLs such as:
 *  - /en/directory?role=DOCTOR             -> /en/directory/doctors (308)
 *  - /en/directory?role=HOSPITAL&country=IN -> /en/directory/hospitals/india (308)
 *  - /en/directory?q=New%20Delhi           -> /en/directory/New%20Delhi (308)
 *  - /en/directory/ENT?role=HOSPITAL       -> /en/directory/hospitals/ENT (308)
 */
function resolveCanonicalDirectoryRedirect(
  activeLocale: string,
  subSegments: string[],
  request: NextRequest,
): NextResponse | null {
  if (subSegments[0] !== 'directory') return null;

  const { searchParams } = request.nextUrl;
  const rawRoleParam = searchParams.get('role')?.trim() || '';
  const rawQParam = searchParams.get('q')?.trim() || '';
  const rawCountryParam = (
    searchParams.get('country') ||
    searchParams.get('countries') ||
    searchParams.get('countryCodes') ||
    ''
  ).trim();

  const parsedRoleFromQuery = rawRoleParam
    ? parseRoleSeoSlug(rawRoleParam)
    : null;
  const countriesFromQuery = rawCountryParam
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  const hasSingleSlugCountry =
    countriesFromQuery.length === 1 &&
    Boolean(countryIso2ToSeoSlug(countriesFromQuery[0]));

  const tailSegments = subSegments.slice(1);
  const existingFilter = parseDirectorySeoSegments(tailSegments);

  // Only redirect when there are legacy query parameters (`role`, `q`, or single `country` on base/role path)
  const shouldCanonicalizeQuery =
    Boolean(parsedRoleFromQuery) ||
    Boolean(rawQParam) ||
    (hasSingleSlugCountry &&
      (tailSegments.length === 0 || Boolean(existingFilter)));

  if (!shouldCanonicalizeQuery) {
    return null;
  }

  const effectiveRole =
    parsedRoleFromQuery?.roleCode || existingFilter?.role || '';
  const effectiveCountries = hasSingleSlugCountry
    ? countriesFromQuery
    : existingFilter?.countries ?? [];

  let effectiveQuery = rawQParam || existingFilter?.query || '';
  if (!effectiveQuery && !existingFilter && tailSegments.length > 0) {
    effectiveQuery = tailSegments
      .map((s) => {
        try {
          return decodeURIComponent(s);
        } catch {
          return s;
        }
      })
      .join(' ')
      .trim();
  }

  const cleanSubPath = buildDirectorySeoPath({
    role: effectiveRole,
    countries: effectiveCountries,
    query: effectiveQuery,
  });

  const target = request.nextUrl.clone();
  const [pathnamePart] = cleanSubPath.split('?');
  target.pathname = `/${activeLocale}${pathnamePart}`;
  if (parsedRoleFromQuery) target.searchParams.delete('role');
  if (rawQParam) target.searchParams.delete('q');
  if (hasSingleSlugCountry) {
    target.searchParams.delete('country');
    target.searchParams.delete('countries');
    target.searchParams.delete('countryCodes');
  }

  return NextResponse.redirect(target, 308);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip Next internals, static assets, sitemap, robots, and files with extensions
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/avatars') ||
    pathname === '/icon.svg' ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const segments = pathname.split('/');
  const firstSegment = segments[1] || '';
  const hasLocalePrefix = SUPPORTED_LOCALES.has(firstSegment);

  // Only honor an explicit user-chosen cookie when URL has NO locale prefix; NEVER force IP/Accept-Language redirects!
  const cookieLocale = request.cookies.get('pc_locale')?.value;
  const fallbackLocale =
    cookieLocale && SUPPORTED_LOCALES.has(cookieLocale)
      ? cookieLocale
      : DEFAULT_LOCALE;

  if (hasLocalePrefix) {
    const activeLocale = firstSegment;
    const subSegments = segments.slice(2).filter(Boolean);
    const subPath = `/${subSegments.join('/')}`.replace(/\/+$/, '') || '/';

    // Replace legacy /medical-tourism and /care-in-india alias URLs cleanly
    if (subPath === '/medical-tourism') {
      const target = request.nextUrl.clone();
      target.pathname = `/${activeLocale}/treatment-in-india`;
      return NextResponse.redirect(target, 308);
    }

    const dirRedirect = resolveCanonicalDirectoryRedirect(
      activeLocale,
      subSegments,
      request,
    );
    if (dirRedirect) return dirRedirect;

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-pc-locale', activeLocale);
    requestHeaders.set('x-pc-subpath', subPath);
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // Unprefixed paths (e.g. /, /directory?role=DOCTOR, /directory?q=New%20Delhi)
  const unprefixedSubSegments = segments.slice(1).filter(Boolean);
  if (pathname === '/medical-tourism') {
    const target = request.nextUrl.clone();
    target.pathname = `/${fallbackLocale}/treatment-in-india`;
    return NextResponse.redirect(target, 308);
  }

  const unprefixedDirRedirect = resolveCanonicalDirectoryRedirect(
    fallbackLocale,
    unprefixedSubSegments,
    request,
  );
  if (unprefixedDirRedirect) return unprefixedDirRedirect;

  const target = request.nextUrl.clone();
  target.pathname =
    pathname === '/' ? `/${fallbackLocale}` : `/${fallbackLocale}${pathname}`;
  return NextResponse.redirect(target, 307);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)',
  ],
};
