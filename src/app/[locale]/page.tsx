import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getCmsHomePage,
  getCmsSite,
  getCommunityPulse,
  getPublicRoles,
  resolveMediaUrl,
} from '@/lib/cms';
import {
  buildHreflangAlternates,
  getDictionary,
  isSupportedLocale,
  localePath,
} from '@/lib/i18n';
import { CmsPageRenderer } from '@/components/cms/CmsPageRenderer';
import { GlobalCommunityPulse } from '@/components/cms/GlobalCommunityPulse';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const [page] = await Promise.all([getCmsHomePage(locale)]);
  const dict = getDictionary(locale);
  const ogImage = resolveMediaUrl(page?.ogImageUrl);
  return {
    title: dict.meta.siteTitle,
    description: dict.home.subheadline,
    alternates: buildHreflangAlternates(locale, '/'),
    ...(ogImage ? { openGraph: { images: [ogImage] } } : {}),
  };
}

export default async function LocalizedHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const [site, page, roles, pulse] = await Promise.all([
    getCmsSite(locale),
    getCmsHomePage(locale),
    getPublicRoles(locale),
    getCommunityPulse(locale),
  ]);
  const dict = getDictionary(locale);

  if (!page) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="cms-heading text-4xl font-semibold">
          {dict.home.headline}
        </h1>
        <p className="mt-4 text-lg" style={{ color: 'var(--cms-muted)' }}>
          {dict.home.subheadline}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href={localePath(locale, '/auth/sign-up')}
            className="rounded-full px-6 py-3 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--cms-primary)' }}
          >
            {dict.home.primaryCta}
          </Link>
          <Link
            href={localePath(locale, '/auth/login')}
            className="rounded-full border px-6 py-3 text-sm font-semibold"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            {dict.nav.signIn}
          </Link>
        </div>
      </main>
    );
  }

  const siteOrigin = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ).replace(/\/$/, '');
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: site.settings.brandName,
        url: `${siteOrigin}/${locale}`,
        description: dict.home.subheadline,
      },
      {
        '@type': 'WebSite',
        name: site.settings.brandName,
        url: `${siteOrigin}/${locale}`,
        inLanguage: dict.meta.htmlLang,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteOrigin}/${locale}/directory/{search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  })
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  return (
    <main>
      <script type="application/ld+json">{jsonLd}</script>
      <CmsPageRenderer
        page={page}
        settings={site.settings}
        roles={roles}
        locale={locale}
        afterHero={
          <GlobalCommunityPulse pulse={pulse} roles={roles} locale={locale} />
        }
      />
    </main>
  );
}
