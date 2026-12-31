import { permanentRedirect } from 'next/navigation';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default async function DirectoryProfileRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const res = await fetch(
      `${API_URL}/directory/profiles/${encodeURIComponent(id)}`,
      { cache: 'no-store' },
    );
    if (res.ok) {
      const json = (await res.json()) as { profile?: { slug?: string } };
      if (json.profile?.slug) {
        permanentRedirect(`/en/directory/${json.profile.slug}`);
      }
    }
  } catch {
    // Fallback redirect below
  }
  permanentRedirect(`/en/directory/${encodeURIComponent(id)}`);
}
