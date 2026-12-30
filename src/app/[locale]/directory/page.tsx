import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  buildHreflangAlternates,
  getDictionary,
  isSupportedLocale,
} from '@/lib/i18n';
import { DirectorySearchView } from '@/components/directory/DirectorySearchView';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const dict = getDictionary(locale);
  return {
    title: `${dict.directory.title} — PurnaCare`,
    description: dict.directory.subtitle,
    alternates: buildHreflangAlternates(locale, '/directory'),
  };
}

export default async function LocalizedDirectoryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  return <DirectorySearchView />;
}
