import type { Metadata } from 'next';
import {
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Devanagari,
  Noto_Sans_SC,
} from 'next/font/google';
import { headers } from 'next/headers';
import {
  bodyFontStack,
  getCmsSite,
  headingFontStack,
  radiusToken,
  resolveMediaUrl,
  safeHex,
} from '@/lib/cms';
import {
  buildHreflangAlternates,
  getDictionary,
  getLocaleMeta,
  matchAcceptLanguage,
  resolveLocale,
} from '@/lib/i18n';
import { LocaleProvider } from '@/components/i18n/LocaleProvider';
import { LanguageSuggestionBanner } from '@/components/i18n/LanguageSuggestionBanner';
import { SiteHeader } from '@/components/cms/SiteHeader';
import { SiteFooter } from '@/components/cms/SiteFooter';
import './globals.css';

const notoSans = Noto_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-noto-sans',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-noto-devanagari',
});

const notoSC = Noto_Sans_SC({
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-noto-sc',
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-noto-arabic',
});

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const reqHeaders = await headers();
  const locale = resolveLocale(reqHeaders.get('x-pc-locale'));
  const site = await getCmsSite(locale);
  const subpath = reqHeaders.get('x-pc-subpath') || '/';
  const dict = getDictionary(locale);
  const favicon = resolveMediaUrl(site.settings.faviconUrl);
  const siteOrigin =
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  return {
    metadataBase: new URL(siteOrigin),
    title: dict.meta.siteTitle,
    description: dict.home.subheadline,
    alternates: buildHreflangAlternates(locale, subpath),
    icons: { icon: favicon || '/icon.svg' },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const reqHeaders = await headers();
  const locale = resolveLocale(reqHeaders.get('x-pc-locale'));
  const site = await getCmsSite(locale);
  const localeMeta = getLocaleMeta(locale);
  const serverSuggested = matchAcceptLanguage(
    reqHeaders.get('accept-language'),
  );

  const { settings } = site;
  const radii = radiusToken(settings.borderRadius);

  const primary = safeHex(settings.primaryColor, '#0B5CAB');
  const primaryDark = safeHex(settings.primaryDarkColor, '#073B70');
  const secondary = safeHex(settings.secondaryColor, '#0D7A8C');
  const accent = safeHex(settings.accentColor, '#0D9488');
  const bg = safeHex(settings.bgColor, '#F2F7FB');
  const surface = safeHex(settings.surfaceColor, '#FFFFFF');
  const ink = safeHex(settings.textColor, '#0B2239');
  const muted = safeHex(settings.mutedTextColor, '#47627D');
  const border = safeHex(settings.borderColor, '#CFE0EE');

  const themeVars = {
    '--cms-primary': primary,
    '--cms-primary-dark': primaryDark,
    '--cms-secondary': secondary,
    '--cms-accent': accent,
    '--cms-bg': bg,
    '--cms-surface': surface,
    '--cms-ink': ink,
    '--cms-muted': muted,
    '--cms-border': border,
    '--cms-heading-font': headingFontStack(settings.headingFont),
    '--cms-body-font': bodyFontStack(settings.bodyFont),
    '--cms-card-radius': radii.card,
    '--cms-btn-radius': radii.button,
    '--cms-image-radius': radii.image,
    '--bg': bg,
    '--ink': ink,
    '--muted': muted,
    '--brand': primary,
    '--brand-dark': primaryDark,
    '--card': surface,
    '--line': border,
  } as React.CSSProperties;

  const fontVarClasses = [
    notoSans.variable,
    notoDevanagari.variable,
    notoSC.variable,
    notoArabic.variable,
  ].join(' ');

  return (
    <html
      lang={localeMeta.htmlLang}
      dir={localeMeta.dir}
      data-scroll-behavior="smooth"
      className={fontVarClasses}
      style={themeVars}
    >
      <body className="flex min-h-screen flex-col">
        <LocaleProvider
          initialLocale={locale}
          serverSuggestedLocale={serverSuggested}
          initialDbUi={site.ui ?? null}
          initialSite={site}
        >
          <LanguageSuggestionBanner />
          <SiteHeader site={site} />
          <div className="flex-1">{children}</div>
          <SiteFooter site={site} />
        </LocaleProvider>
      </body>
    </html>
  );
}
