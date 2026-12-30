import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p
        className="text-xs font-semibold uppercase tracking-[0.2em]"
        style={{ color: 'var(--cms-primary)' }}
      >
        404 · Page Not Found
      </p>
      <h1 className="cms-heading mt-3 text-4xl font-semibold">
        We couldn&apos;t find that page.
      </h1>
      <p className="mt-4 text-base leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
        The page may have moved, been unpublished in the CMS, or the address may be misspelled.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full px-6 py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--cms-primary)' }}
        >
          Back to Home
        </Link>
        <Link
          href="/services"
          className="rounded-full border bg-white px-6 py-3 text-sm font-semibold"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          Care & Services
        </Link>
        <Link
          href="/contact"
          className="rounded-full border bg-white px-6 py-3 text-sm font-semibold"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          Contact Desk
        </Link>
      </div>
    </main>
  );
}
