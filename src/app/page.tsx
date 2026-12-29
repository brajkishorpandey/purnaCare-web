import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';

export default function HomePage() {
  return (
    <main>
      <SiteHeader />
      <section className="mx-auto max-w-6xl px-4 py-16">
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--brand)]">Always free to join</p>
        <h1 className="mt-4 max-w-3xl text-5xl leading-tight">
          A global community for care, recovery, and medical travel.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-[var(--muted)]">
          Patients, hospitals, clinicians, caregivers, and journey partners can connect directly.
          Every account starts on the Free plan. There is no checkout, subscription, or paid ranking.
        </p>
        <div className="mt-8 flex gap-4">
          <Link href="/auth/sign-up" className="rounded-full bg-[var(--brand)] px-6 py-3 text-white">
            Register free
          </Link>
          <Link href="/auth/login" className="rounded-full border border-[var(--line)] px-6 py-3">
            Sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
