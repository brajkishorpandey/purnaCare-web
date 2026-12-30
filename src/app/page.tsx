import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getCmsHomePage,
  getCmsSite,
  getCommunityPulse,
  getPublicRoles,
  resolveMediaUrl,
} from '@/lib/cms';
import { CmsPageRenderer } from '@/components/cms/CmsPageRenderer';
import { GlobalCommunityPulse } from '@/components/cms/GlobalCommunityPulse';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [site, page] = await Promise.all([getCmsSite(), getCmsHomePage()]);
  const ogImage = resolveMediaUrl(page?.ogImageUrl);
  return {
    title:
      page?.metaTitle || `${site.settings.brandName} — ${site.settings.tagline}`,
    description:
      page?.metaDescription || site.settings.footerDescription || undefined,
    ...(ogImage ? { openGraph: { images: [ogImage] } } : {}),
  };
}

export default async function HomePage() {
  const [site, page, roles, pulse] = await Promise.all([
    getCmsSite(),
    getCmsHomePage(),
    getPublicRoles(),
    getCommunityPulse(),
  ]);

  if (!page) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="cms-heading text-4xl font-semibold">
          Welcome to {site.settings.brandName}
        </h1>
        <p className="mt-4 text-lg" style={{ color: 'var(--cms-muted)' }}>
          {site.settings.tagline}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/auth/sign-up"
            className="rounded-full px-6 py-3 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--cms-primary)' }}
          >
            Register free
          </Link>
          <Link
            href="/auth/login"
            className="rounded-full border px-6 py-3 text-sm font-semibold"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            Sign in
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
        url: siteOrigin,
        description:
          site.settings.footerDescription || site.settings.tagline,
      },
      {
        '@type': 'WebSite',
        name: site.settings.brandName,
        url: siteOrigin,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteOrigin}/directory?q={search_term_string}`,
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
        afterHero={<GlobalCommunityPulse pulse={pulse} roles={roles} />}
      />
    </main>
  );
}
