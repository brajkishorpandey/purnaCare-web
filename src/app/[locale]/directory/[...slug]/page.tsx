import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  buildHreflangAlternates,
  getDictionary,
  isSupportedLocale,
} from '@/lib/i18n';
import { DirectorySearchView } from '@/components/directory/DirectorySearchView';
import { DirectoryProfileView } from '@/components/directory/DirectoryProfileView';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveSlugIntent(slug: string[]):
  | { kind: 'profile'; id: string }
  | { kind: 'search'; query: string } {
  if (slug.length === 1 && UUID_RE.test(slug[0])) {
    return { kind: 'profile', id: slug[0] };
  }
  if (slug.length === 2 && slug[0] === 'profile' && UUID_RE.test(slug[1])) {
    return { kind: 'profile', id: slug[1] };
  }
  const decoded = slug
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    .join(' ')
    .trim();
  return { kind: 'search', query: decoded };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const dict = getDictionary(locale);
  const intent = resolveSlugIntent(slug);

  if (intent.kind === 'profile') {
    return {
      title: `${dict.directory.title} — PurnaCare`,
      description: dict.directory.subtitle,
      alternates: buildHreflangAlternates(
        locale,
        `/directory/${encodeURIComponent(intent.id)}`,
      ),
    };
  }

  return {
    title: `${dict.directory.searchResultsFor.replace(
      '{query}',
      intent.query,
    )} — PurnaCare`,
    description: dict.directory.subtitle,
    alternates: buildHreflangAlternates(
      locale,
      `/directory/${encodeURIComponent(intent.query)}`,
    ),
  };
}

export default async function LocalizedDirectoryCatchAllPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const intent = resolveSlugIntent(slug);
  if (intent.kind === 'profile') {
    return <DirectoryProfileView profileIdProp={intent.id} />;
  }

  return <DirectorySearchView initialPathQuery={intent.query} />;
}
