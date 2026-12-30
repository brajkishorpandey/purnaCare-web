import type { MetadataRoute } from 'next';
import { getCmsSite } from '@/lib/cms';
import { LOCALE_OPTIONS, buildHreflangAlternates } from '@/lib/i18n';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
).replace(/\/$/, '');

export const dynamic = 'force-dynamic';

const FEATURED_DIRECTORY_PATHS = [
  '/directory',
  '/directory/New%20Delhi',
  '/directory/Bengaluru',
  '/directory/Singapore',
  '/directory/Dubai',
  '/directory/Cardiology',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getCmsSite();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  const subpaths: Array<{ path: string; priority: number; freq: 'daily' | 'weekly' }> = [
    { path: '/', priority: 1, freq: 'daily' },
    { path: '/treatment-in-india', priority: 0.96, freq: 'weekly' },
    ...FEATURED_DIRECTORY_PATHS.map((p) => ({
      path: p,
      priority: p === '/directory' ? 0.95 : 0.88,
      freq: 'daily' as const,
    })),
  ];

  for (const page of site.pages) {
    if (page.isHome || page.slug === 'medical-tourism') continue;
    subpaths.push({
      path: `/${encodeURIComponent(page.slug)}`,
      priority: 0.8,
      freq: 'weekly',
    });
  }

  for (const item of subpaths) {
    for (const loc of LOCALE_OPTIONS) {
      const suffix = item.path === '/' ? '' : item.path;
      const alternates = buildHreflangAlternates(loc.code, item.path);
      entries.push({
        url: `${SITE_URL}/${loc.code}${suffix}`,
        lastModified: now,
        changeFrequency: item.freq,
        priority: item.priority,
        alternates: {
          languages: alternates.languages,
        },
      });
    }
  }

  return entries;
}
