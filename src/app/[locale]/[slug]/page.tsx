import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import {
  getCmsPageBySlug,
  getCmsSite,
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
import { IndiaCareExplorer } from '@/components/cms/IndiaCareExplorer';
import { ShareBar } from '@/components/directory/ShareBar';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  if (slug === 'medical-tourism' || slug === 'care-in-india') {
    const dict = getDictionary(locale);
    return {
      title: dict.treatmentIndia.metaTitle,
      description: dict.treatmentIndia.metaDescription,
      alternates: buildHreflangAlternates(locale, '/treatment-in-india'),
    };
  }
  const page = await getCmsPageBySlug(slug, locale);
  if (!page) return {};
  const ogImage = resolveMediaUrl(page.ogImageUrl);
  return {
    title:
      slug === 'treatment-in-india'
        ? page.metaTitle ||
          'Care & Treatment in India — Compare 100+ Top Hospitals & Free Reviews | PurnaCare'
        : page.metaTitle || `${page.title} — PurnaCare`,
    description:
      page.metaDescription ||
      (slug === 'treatment-in-india'
        ? 'Search and compare 100+ verified Indian hospitals across Cardiology, Oncology, Orthopedics, ENT, Ayurveda & free second-opinion desks. Direct enquiries, 0% commission.'
        : undefined),
    alternates: buildHreflangAlternates(locale, `/${page.slug}`),
    ...(ogImage ? { openGraph: { images: [ogImage] } } : {}),
  };
}

export default async function LocalizedCmsSlugPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) notFound();

  if (slug.toLowerCase() === 'medical-tourism') {
    redirect(localePath(locale, '/treatment-in-india'));
  }
  if (slug.toLowerCase() === 'care-in-india') {
    permanentRedirect(localePath(locale, '/treatment-in-india'));
  }

  const [site, page, roles] = await Promise.all([
    getCmsSite(locale),
    getCmsPageBySlug(slug, locale),
    getPublicRoles(locale),
  ]);

  if (!page) {
    notFound();
  }

  const isIndiaCare = page.slug === 'treatment-in-india';
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ).replace(/\/$/, '');
  const indiaJsonLd = isIndiaCare
    ? {
        '@context': 'https://schema.org',
        '@type': 'MedicalWebPage',
        name: 'Care & Treatment in India — PurnaCare Hospital Directory & Guide',
        description:
          'Compare accredited Indian hospitals, free vs. paid report reviews, step-by-step visa & recovery guidance, and send direct enquiries with zero commission.',
        url: `${siteUrl}${localePath(locale, '/treatment-in-india')}`,
      }
    : null;

  return (
    <main>
      {indiaJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(indiaJsonLd) }}
        />
      ) : null}
      {isIndiaCare && page.sections.length > 0 ? (
        <>
          <CmsPageRenderer
            page={{ ...page, sections: page.sections.slice(0, 1) }}
            settings={site.settings}
            roles={roles}
            locale={locale}
          />
          <IndiaCareExplorer />
          <CmsPageRenderer
            page={{ ...page, sections: page.sections.slice(1) }}
            settings={site.settings}
            roles={roles}
            locale={locale}
          />
        </>
      ) : (
        <CmsPageRenderer
          page={page}
          settings={site.settings}
          roles={roles}
          locale={locale}
        />
      )}
      <div className="mx-auto flex max-w-6xl justify-end px-4 py-6 sm:px-6">
        <ShareBar
          title={page.metaTitle || page.title}
          path={localePath(locale, `/${page.slug}`)}
        />
      </div>
    </main>
  );
}
