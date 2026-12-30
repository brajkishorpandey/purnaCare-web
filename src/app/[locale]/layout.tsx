import { notFound } from 'next/navigation';
import { isSupportedLocale } from '@/lib/i18n';

export default async function LocaleSegmentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }
  return <>{children}</>;
}
