'use client';

import { useEffect, useState } from 'react';

const DEFAULT_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export function ShareBar({
  path,
  title,
  compact = false,
}: {
  path: string;
  title: string;
  compact?: boolean;
}) {
  const [origin, setOrigin] = useState(DEFAULT_ORIGIN);
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
      setCanNativeShare(typeof navigator !== 'undefined' && 'share' in navigator);
    }
  }, []);

  const safePath =
    path.startsWith('/') && !path.startsWith('//') && !path.includes('\\')
      ? path
      : '/';
  const fullUrl = `${origin.replace(/\/$/, '')}${safePath}`;
  const shareText = `${title} — Free Global Healthcare Community`;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${fullUrl}`)}`;
  const linkedinHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(fullUrl)}`;
  const xHref = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(fullUrl)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, text: shareText, url: fullUrl });
    } catch {
      // User dismissed share sheet
    }
  }

  const btnClass = compact
    ? 'rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-[var(--cms-tint)]'
    : 'rounded-full border bg-white px-3.5 py-1.5 text-xs font-semibold transition hover:bg-[var(--cms-tint)]';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className={btnClass}
        style={{ borderColor: 'var(--cms-border)', color: '#128C7E' }}
      >
        WhatsApp
      </a>
      <a
        href={linkedinHref}
        target="_blank"
        rel="noopener noreferrer"
        className={btnClass}
        style={{ borderColor: 'var(--cms-border)', color: '#0A66C2' }}
      >
        LinkedIn
      </a>
      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        className={btnClass}
        style={{ borderColor: 'var(--cms-border)' }}
      >
        Share on X
      </a>
      {canNativeShare ? (
        <button
          type="button"
          onClick={nativeShare}
          className={btnClass}
          style={{ borderColor: 'var(--cms-border)' }}
        >
          Share…
        </button>
      ) : null}
      <button
        type="button"
        onClick={copyLink}
        className={btnClass}
        style={{
          borderColor: copied ? 'var(--cms-primary)' : 'var(--cms-border)',
          color: copied ? 'var(--cms-primary-dark)' : undefined,
        }}
      >
        {copied ? '✓ Link Copied' : 'Copy Link'}
      </button>
    </div>
  );
}
