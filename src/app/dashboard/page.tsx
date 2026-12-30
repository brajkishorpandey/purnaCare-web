'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import Link from 'next/link';
import { api, SessionUser } from '@/lib/api';

type CurrentPlan = {
  plan: { name: string; code: string };
  assignment: { expiresAt: string | null };
  billingEnabled: boolean;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [plan, setPlan] = useState<CurrentPlan | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api<SessionUser>('/me'), api<CurrentPlan>('/plans/current')])
      .then(([me, current]) => {
        setUser(me);
        setPlan(current);
      })
      .catch(() => {
        setError('Please sign in to view your dashboard.');
        router.push('/auth/login');
      });
  }, [router]);

  return (
    <main>
      <SiteHeader />
      <section className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-3xl">Dashboard</h1>
        {error ? <p className="mt-4 text-red-700">{error}</p> : null}
        {user && plan ? (
          <div className="mt-6 grid gap-4">
            <article className="rounded-2xl bg-white p-6 shadow-sm">
              <p className="text-sm text-[var(--muted)]">Signed in as</p>
              <h2 className="text-2xl">{user.displayName}</h2>
              <p className="mt-2 text-sm">Roles: {user.roles.join(', ')}</p>
              <div className="mt-3 space-y-1 text-sm">
                {(user.profiles ?? []).map((profile) => (
                  <p key={profile.role}>
                    {profile.role.replaceAll('_', ' ')} profile: {profile.completenessPct}% ·{' '}
                    {profile.status}
                  </p>
                ))}
              </div>
              <Link href="/dashboard/profile" className="mt-4 inline-block text-[var(--brand)]">
                Complete or edit role profile
              </Link>
            </article>
            <article className="rounded-2xl bg-white p-6 shadow-sm">
              <p className="text-sm uppercase tracking-[0.18em] text-[var(--brand)]">Current Plan: {plan.plan.code}</p>
              <h2 className="mt-2 text-2xl">{plan.plan.name}</h2>
              <p className="mt-2 text-[var(--muted)]">
                This account uses the Free plan. All current platform services remain available at no charge.
                Expiration: {plan.assignment.expiresAt ? plan.assignment.expiresAt : 'Never'}.
              </p>
            </article>
          </div>
        ) : (
          <p className="mt-6">Loading your account…</p>
        )}
      </section>
    </main>
  );
}
