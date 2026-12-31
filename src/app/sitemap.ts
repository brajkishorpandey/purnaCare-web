import type { MetadataRoute } from 'next';
import { getCmsSite } from '@/lib/cms';
import { LOCALE_OPTIONS, buildHreflangAlternates } from '@/lib/i18n';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
).replace(/\/$/, '');
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const dynamic = 'force-dynamic';

const FEATURED_DIRECTORY_PATHS = [
  '/directory',
  '/directory/hospitals',
  '/directory/doctors',
  '/directory/nurses',
  '/directory/caregivers',
  '/directory/physiotherapists',
  '/directory/hospitals/india',
  '/directory/New%20Delhi',
  '/directory/Gurugram',
  '/directory/Noida',
  '/directory/Chandigarh',
  '/directory/Mohali',
  '/directory/Panchkula',
  '/directory/Bengaluru',
  '/directory/Mumbai',
  '/directory/Chennai',
  '/directory/Hyderabad',
  '/directory/Kolkata',
  '/directory/Pune',
  '/directory/Ahmedabad',
  '/directory/Cardiology',
  '/directory/ENT',
  '/directory/Ayurveda',
];

async function fetchProviderSlugs(): Promise<
  Array<{ slug: string; updatedAt: string }>
> {
  try {
    const res = await fetch(`${API_URL}/directory/slugs`, {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      items?: Array<{ slug: string; updatedAt: string }>;
    };
    return data.items ?? [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, providerSlugs] = await Promise.all([
    getCmsSite(),
    fetchProviderSlugs(),
  ]);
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

  // Include every active hospital & provider SEO slug URL (canonical /en + hreflang)
  for (const ps of providerSlugs) {
    const pPath = `/directory/${encodeURIComponent(ps.slug)}`;
    const alternates = buildHreflangAlternates('en', pPath);
    entries.push({
      url: `${SITE_URL}/en${pPath}`,
      lastModified: ps.updatedAt ? new Date(ps.updatedAt) : now,
      changeFrequency: 'weekly',
      priority: 0.85,
      alternates: {
        languages: alternates.languages,
      },
    });
  }

  return entries;
}
