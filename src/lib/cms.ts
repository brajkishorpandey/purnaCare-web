import { cache } from 'react';

export const PUBLIC_API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export type CmsMenuItem = {
  id: string;
  label: string;
  href: string;
  openInNewTab: boolean;
  children: Array<{
    id: string;
    label: string;
    href: string;
    openInNewTab: boolean;
  }>;
};

export type CmsFooterMenu = {
  code: string;
  label: string;
  items: CmsMenuItem[];
};

export type CmsSiteSettings = {
  id: string;
  brandName: string;
  tagline: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  announcementEnabled: boolean;
  announcementText: string | null;
  announcementHref: string | null;
  primaryColor: string;
  primaryDarkColor: string;
  secondaryColor: string;
  accentColor: string;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  headingFont: string;
  bodyFont: string;
  borderRadius: string;
  footerDescription: string | null;
  footerCopyright: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  contactAddress: string | null;
  socialLinks: Array<{ label: string; href: string }>;
};

export type CmsSitePayload = {
  settings: CmsSiteSettings;
  menus: {
    header: CmsMenuItem[];
    footer: CmsFooterMenu[];
  };
  pages: Array<{
    id: string;
    slug: string;
    title: string;
    isHome: boolean;
    metaDescription: string | null;
  }>;
  ui?: Record<string, unknown> | null;
};

export type CmsSectionType =
  | 'HERO'
  | 'STATS'
  | 'FEATURE_GRID'
  | 'IMAGE_TEXT'
  | 'STEPS'
  | 'ROLE_SHOWCASE'
  | 'FAQ'
  | 'RICH_TEXT'
  | 'CONTACT_INFO'
  | 'CTA_BANNER'
  | 'DATA_TABLE';

export type CmsSection = {
  id: string;
  pageId: string;
  type: CmsSectionType;
  title: string;
  bgTone: string;
  sortOrder: number;
  isVisible: boolean;
  content: Record<string, unknown>;
};

export type CmsPage = {
  id: string;
  slug: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  ogImageUrl: string | null;
  isHome: boolean;
  sections: CmsSection[];
};

export type PublicRole = {
  code: string;
  label: string;
};

export type CommunityPulseProvider = {
  id: string;
  slug?: string;
  displayName: string;
  role: string | null;
  professionalTitle: string | null;
  primarySpecialty: string | null;
  experienceYears: number | null;
  cityName: string | null;
  stateName: string | null;
  countryCode: string;
  countryName: string;
  countryFlag: string | null;
  avatarKey: string | null;
  ratingAvg: number;
  ratingCount: number;
  isFeatured: boolean;
  isVerifiedBadge: boolean;
  listingSource?:
    | 'DOCUMENT_VERIFIED'
    | 'UNCLAIMED_PUBLIC_REFERENCE'
    | 'SELF_DECLARED_MEMBER';
};

export type CommunityPulseReview = {
  id: string;
  rating: number;
  comment: string;
  authorName: string;
  authorCountry: string;
  authorRole: string | null;
  providerId: string;
  providerSlug?: string;
  providerName: string;
  providerRole: string | null;
  providerSpecialty: string | null;
  providerCity: string | null;
  providerCountry: string;
};

export type CommunityPulsePayload = {
  counts: {
    countries: number;
    cities: number;
    roles: number;
    providers: number;
    reviews: number;
  };
  roleCounts: Record<string, number>;
  hubs: Array<{
    city: string;
    displayCity?: string;
    country: string;
    flag: string;
  }>;
  featuredProviders: CommunityPulseProvider[];
  recentReviews: CommunityPulseReview[];
};

export const FALLBACK_SITE: CmsSitePayload = {
  settings: {
    id: 'default',
    brandName: 'PurnaCare',
    tagline: 'Trusted Global Healthcare & Medical Tourism Community',
    logoUrl: null,
    faviconUrl: null,
    announcementEnabled: true,
    announcementText:
      'Join clinicians, hospitals & families across 250 countries — 100% Free Forever · 0% Commission · Protected by 2FA.',
    announcementHref: '/auth/sign-up',
    primaryColor: '#0B5CAB',
    primaryDarkColor: '#073B70',
    secondaryColor: '#0D7A8C',
    accentColor: '#0D9488',
    bgColor: '#F2F7FB',
    surfaceColor: '#FFFFFF',
    textColor: '#0B2239',
    mutedTextColor: '#47627D',
    borderColor: '#CFE0EE',
    headingFont: 'sans',
    bodyFont: 'sans',
    borderRadius: 'rounded',
    footerDescription:
      'PurnaCare connects patients, hospitals, clinicians, caregivers, and travel partners across borders — free for the global healthcare community.',
    footerCopyright:
      '© 2026 PurnaCare Community Platform. Informational network — not a substitute for emergency medical care.',
    contactEmail: 'community@purnacare.local',
    contactPhone: null,
    contactAddress: 'Global Remote Community · Serving members worldwide',
    socialLinks: [],
  },
  menus: {
    header: [
      { id: 'home', label: 'Home', href: '/', openInNewTab: false, children: [] },
      { id: 'about', label: 'About', href: '/about', openInNewTab: false, children: [] },
      {
        id: 'services',
        label: 'Care & Services',
        href: '/services',
        openInNewTab: false,
        children: [],
      },
      { id: 'faq', label: 'FAQ', href: '/faq', openInNewTab: false, children: [] },
      { id: 'contact', label: 'Contact', href: '/contact', openInNewTab: false, children: [] },
    ],
    footer: [],
  },
  pages: [],
};

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function safeHex(value: string | undefined | null, fallback: string): string {
  return value && HEX_RE.test(value.trim()) ? value.trim() : fallback;
}

export function safeHref(value: string | undefined | null, fallback = '/'): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (trimmed.startsWith('/')) {
    return trimmed.startsWith('//') || trimmed.includes('\\') ? fallback : trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? trimmed
      : fallback;
  } catch {
    return fallback;
  }
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  if (trimmed.startsWith('/api/')) {
    try {
      return `${new URL(PUBLIC_API_URL).origin}${trimmed}`;
    } catch {
      return `http://localhost:4000${trimmed}`;
    }
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return '';
}

const UNIVERSAL_MULTISCRIPT_STACK =
  'var(--font-noto-sans), var(--font-noto-devanagari), var(--font-noto-sc), var(--font-noto-arabic), "Kohinoor Devanagari", "Nirmala UI", "Mangal", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';

export function headingFontStack(preset: string): string {
  switch (preset) {
    case 'rounded':
      return `var(--font-noto-sans), var(--font-noto-devanagari), var(--font-noto-sc), var(--font-noto-arabic), "Nunito", "Quicksand", ui-rounded, "Kohinoor Devanagari", "Nirmala UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    case 'editorial':
      return `var(--font-noto-sans), var(--font-noto-devanagari), var(--font-noto-sc), var(--font-noto-arabic), "Iowan Old Style", "Palatino Linotype", Georgia, "Kohinoor Devanagari", "Nirmala UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    case 'sans':
    default:
      return UNIVERSAL_MULTISCRIPT_STACK;
  }
}

export function bodyFontStack(preset: string): string {
  if (preset === 'serif') {
    return `var(--font-noto-sans), var(--font-noto-devanagari), var(--font-noto-sc), var(--font-noto-arabic), Georgia, "Times New Roman", "Kohinoor Devanagari", "Nirmala UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
  }
  return UNIVERSAL_MULTISCRIPT_STACK;
}

export function radiusToken(preset: string): { card: string; button: string; image: string } {
  switch (preset) {
    case 'sharp':
      return { card: '0.375rem', button: '0.375rem', image: '0.375rem' };
    case 'pill':
      return { card: '1.75rem', button: '9999px', image: '1.75rem' };
    case 'rounded':
    default:
      return { card: '1.25rem', button: '9999px', image: '1.25rem' };
  }
}

async function fetchJsonWithTimeout<T>(
  path: string,
  locale = 'en',
  timeoutMs = 4000,
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const sep = path.includes('?') ? '&' : '?';
    const res = await fetch(
      `${PUBLIC_API_URL}${path}${sep}lang=${encodeURIComponent(locale)}`,
      {
        cache: 'no-store',
        headers: { 'x-pc-locale': locale },
        signal: controller.signal,
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export const getCmsSite = cache(
  async (locale = 'en'): Promise<CmsSitePayload> => {
    const data = await fetchJsonWithTimeout<CmsSitePayload>(
      '/cms/site',
      locale,
    );
    if (!data || !data.settings) return FALLBACK_SITE;
    return data;
  },
);

export const getCmsHomePage = cache(
  async (locale = 'en'): Promise<CmsPage | null> => {
    const data = await fetchJsonWithTimeout<{ page: CmsPage }>(
      '/cms/pages/home',
      locale,
    );
    return data?.page ?? null;
  },
);

export const getCmsPageBySlug = cache(
  async (slug: string, locale = 'en'): Promise<CmsPage | null> => {
    const data = await fetchJsonWithTimeout<{ page: CmsPage }>(
      `/cms/pages/${encodeURIComponent(slug.toLowerCase())}`,
      locale,
    );
    return data?.page ?? null;
  },
);

export const getPublicRoles = cache(
  async (locale = 'en'): Promise<PublicRole[]> => {
    const data = await fetchJsonWithTimeout<{ roles: PublicRole[] }>(
      '/roles',
      locale,
    );
    return data?.roles ?? [];
  },
);

export const getCommunityPulse = cache(
  async (locale = 'en'): Promise<CommunityPulsePayload | null> => {
    return fetchJsonWithTimeout<CommunityPulsePayload>(
      '/cms/community-pulse',
      locale,
    );
  },
);
