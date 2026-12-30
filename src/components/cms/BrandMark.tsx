import { resolveMediaUrl } from '@/lib/cms';

export function BrandMark({
  brandName,
  logoUrl,
  size = 34,
}: {
  brandName: string;
  logoUrl?: string | null;
  size?: number;
}) {
  const resolved = resolveMediaUrl(logoUrl);
  if (resolved) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resolved}
        alt={brandName}
        width={size}
        height={size}
        className="rounded-xl object-cover shadow-sm"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
      style={{
        width: size,
        height: size,
        background:
          'linear-gradient(135deg, var(--cms-primary) 0%, var(--cms-secondary) 100%)',
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 5v14M5 12h14" />
        <circle cx="12" cy="12" r="9" opacity="0.35" />
      </svg>
    </span>
  );
}
