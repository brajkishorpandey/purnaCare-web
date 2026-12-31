const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1'
).replace(/\/api\/v1\/?$/, '');

export function resolveProfileImageSrc(
  avatarKey?: string | null,
  explicitImageUrl?: string | null,
): string | null {
  const candidate =
    explicitImageUrl && explicitImageUrl.trim()
      ? explicitImageUrl.trim()
      : avatarKey && avatarKey.trim()
        ? avatarKey.trim()
        : null;
  if (!candidate) return null;
  if (candidate.startsWith('/api/v1/')) return `${API_ORIGIN}${candidate}`;
  if (candidate.startsWith('/') || candidate.startsWith('http')) {
    return candidate;
  }
  return `/avatars/${candidate}.svg`;
}

export function isCampusPhotoSrc(src?: string | null): boolean {
  if (!src) return false;
  return (
    src.includes('/images/hospitals/') ||
    src.includes('/directory/gallery/') ||
    src.endsWith('.jpg') ||
    src.endsWith('.jpeg') ||
    src.endsWith('.png') ||
    src.endsWith('.webp')
  );
}
