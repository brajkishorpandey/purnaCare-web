import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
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
import { ShareBar } from '@/components/directory/ShareBar';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  if (slug === 'medical-tourism') {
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
    title: page.metaTitle || `${page.title} — PurnaCare`,
    description: page.metaDescription || undefined,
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

  const [site, page, roles] = await Promise.all([
    getCmsSite(locale),
    getCmsPageBySlug(slug, locale),
    getPublicRoles(locale),
  ]);

  if (!page) {
    notFound();
  }

  return (
    <main>
      <CmsPageRenderer
        page={page}
        settings={site.settings}
        roles={roles}
        locale={locale}
      />
      <div className="mx-auto flex max-w-6xl justify-end px-4 py-6 sm:px-6">
        <ShareBar
          title={page.metaTitle || page.title}
          path={localePath(locale, `/${page.slug}`)}
        />
      </div>
    </main>
  );
}
