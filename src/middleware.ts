import { NextRequest, NextResponse } from 'next/server';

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

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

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
    const subSegments = segments.slice(2);
    const subPath = `/${subSegments.join('/')}`.replace(/\/+$/, '') || '/';

    // Replace legacy /medical-tourism URL with /treatment-in-india
    if (subPath === '/medical-tourism') {
      const target = request.nextUrl.clone();
      target.pathname = `/${activeLocale}/treatment-in-india`;
      return NextResponse.redirect(target, 308);
    }

    // Canonicalize /<locale>/directory?q=New%20Delhi -> /<locale>/directory/New%20Delhi
    const q = searchParams.get('q')?.trim();
    if (subPath === '/directory' && q) {
      const target = request.nextUrl.clone();
      target.pathname = `/${activeLocale}/directory/${encodeURIComponent(q)}`;
      target.searchParams.delete('q');
      return NextResponse.redirect(target, 307);
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-pc-locale', activeLocale);
    requestHeaders.set('x-pc-subpath', subPath);
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  // Unprefixed paths (e.g. /, /directory?q=New%20Delhi, /auth/verify-email?token=...)
  const target = request.nextUrl.clone();
  if (pathname === '/medical-tourism') {
    target.pathname = `/${fallbackLocale}/treatment-in-india`;
    return NextResponse.redirect(target, 308);
  }

  const q = searchParams.get('q')?.trim();
  if (pathname === '/directory' && q) {
    target.pathname = `/${fallbackLocale}/directory/${encodeURIComponent(q)}`;
    target.searchParams.delete('q');
    return NextResponse.redirect(target, 307);
  }

  target.pathname =
    pathname === '/' ? `/${fallbackLocale}` : `/${fallbackLocale}${pathname}`;
  return NextResponse.redirect(target, 307);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)'],
};
