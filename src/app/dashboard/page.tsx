'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ShareBar } from '@/components/directory/ShareBar';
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
  const [openEnquiries, setOpenEnquiries] = useState(0);
  const [savedCount, setSavedCount] = useState(0);
  const [journeyCount, setJourneyCount] = useState(0);
  const [reqSummary, setReqSummary] = useState<{
    isPatient: boolean;
    myOpenCount: number;
    matchingOpenBoardCount: number;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api<SessionUser>('/me'),
      api<CurrentPlan>('/plans/current'),
      api<{ openIncomingCount: number }>('/me/enquiries').catch(() => ({
        openIncomingCount: 0,
      })),
      api<{ saved: unknown[] }>('/me/saved-providers').catch(() => ({
        saved: [],
      })),
      api<{ journeys: unknown[] }>('/me/journeys').catch(() => ({
        journeys: [],
      })),
      api<{
        isPatient: boolean;
        myOpenCount: number;
        matchingOpenBoardCount: number;
      }>('/requirements/summary').catch(() => null),
    ])
      .then(([me, current, enq, sv, jn, reqSum]) => {
        setUser(me);
        setPlan(current);
        setOpenEnquiries(enq.openIncomingCount);
        setSavedCount(sv.saved.length);
        setJourneyCount(jn.journeys.length);
        setReqSummary(reqSum);
      })
      .catch(() => {
        setError('Please sign in to view your dashboard.');
        router.push('/auth/login');
      });
  }, [router]);

  const isProvider = Boolean(
    user?.roles.some((r) => r !== 'PATIENT' && r !== 'ADMIN' && r !== 'MODERATOR'),
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--cms-primary)' }}>
            Member Command Center
          </p>
          <h1 className="cms-heading mt-1 text-3xl font-semibold sm:text-4xl">
            {user ? `Welcome, ${user.displayName}` : 'Dashboard'}
          </h1>
        </div>
        <Link
          href="/directory"
          className="rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--cms-primary)' }}
        >
          Browse Care Directory
        </Link>
      </div>

      {error ? <p className="mt-4 text-red-700">{error}</p> : null}

      {user && plan ? (
        <div className="mt-7 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Link
              href="/dashboard/profile"
              className="rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <p className="text-xs font-semibold uppercase" style={{ color: 'var(--cms-muted)' }}>
                Role Profile
              </p>
              <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--cms-primary-dark)' }}>
                {user.profiles?.[0]?.completenessPct ?? 0}%
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--cms-muted)' }}>
                {user.roles.join(', ').replaceAll('_', ' ')} · Edit profile & privacy →
              </p>
            </Link>

            <Link
              href="/dashboard/requirements"
              className="rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderColor: 'var(--cms-primary)' }}
            >
              <p className="text-xs font-bold uppercase" style={{ color: 'var(--cms-primary)' }}>
                {reqSummary?.isPatient ? 'My Care Requirements' : 'Open Patient Jobs'}
              </p>
              <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--cms-primary-dark)' }}>
                {reqSummary?.isPatient
                  ? `${reqSummary.myOpenCount} open`
                  : `${reqSummary?.matchingOpenBoardCount ?? 0} matched`}
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--cms-muted)' }}>
                {reqSummary?.isPatient
                  ? 'Post role-targeted care needs →'
                  : 'Role-matched open requirements →'}
              </p>
            </Link>

            <Link
              href="/dashboard/enquiries"
              className="rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <p className="text-xs font-semibold uppercase" style={{ color: 'var(--cms-muted)' }}>
                Care Enquiries
              </p>
              <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--cms-primary-dark)' }}>
                {openEnquiries} open
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--cms-muted)' }}>
                View incoming & sent messages →
              </p>
            </Link>

            <Link
              href="/dashboard/journeys"
              className="rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <p className="text-xs font-semibold uppercase" style={{ color: 'var(--cms-muted)' }}>
                Care Journeys
              </p>
              <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--cms-primary-dark)' }}>
                {journeyCount}
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--cms-muted)' }}>
                Checklist & travel planner →
              </p>
            </Link>

            <Link
              href="/dashboard/journeys"
              className="rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <p className="text-xs font-semibold uppercase" style={{ color: 'var(--cms-muted)' }}>
                Saved Shortlist
              </p>
              <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--cms-primary-dark)' }}>
                {savedCount}
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--cms-muted)' }}>
                Bookmarked providers →
              </p>
            </Link>
          </div>

          <section
            className="rounded-2xl border p-6 shadow-sm"
            style={{
              backgroundColor: 'var(--cms-tint)',
              borderColor: 'var(--cms-border)',
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--cms-primary)' }}>
                  Grow the Free Care Community
                </p>
                <h2 className="cms-heading mt-1 text-2xl font-semibold">
                  {isProvider
                    ? 'Share your free PurnaCare profile with patients & colleagues'
                    : 'Invite trusted doctors, nurses, caregivers & travel partners'}
                </h2>
                <p className="mt-1.5 text-sm" style={{ color: 'var(--cms-muted)' }}>
                  {isProvider
                    ? 'Share your directory card on WhatsApp, LinkedIn, or X. Your phone masking and privacy rules stay protected automatically.'
                    : 'Help families worldwide discover compassionate care without paid rankings or commissions.'}
                </p>
              </div>
              {isProvider ? (
                <Link
                  href={`/directory/${user.id}`}
                  className="rounded-full border bg-white px-4 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  Preview My Card ↗
                </Link>
              ) : null}
            </div>
            <div className="mt-4">
              <ShareBar
                path={isProvider ? `/directory/${user.id}` : '/auth/sign-up'}
                title={
                  isProvider
                    ? `${user.displayName} on PurnaCare`
                    : 'Join PurnaCare Free Global Healthcare Community'
                }
              />
            </div>
          </section>

          <article className="rounded-2xl border bg-white p-6 shadow-sm" style={{ borderColor: 'var(--cms-border)' }}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--cms-primary)' }}>
              Current Plan · {plan.plan.code}
            </p>
            <h2 className="mt-1 text-xl font-semibold">{plan.plan.name} Plan</h2>
            <p className="mt-1.5 text-sm" style={{ color: 'var(--cms-muted)' }}>
              All current PurnaCare services remain free — no subscriptions, no commissions, and no paid search placement. Expiration:{' '}
              {plan.assignment.expiresAt ? plan.assignment.expiresAt : 'Never'}.
            </p>
          </article>
        </div>
      ) : (
        <p className="mt-6">Loading your account…</p>
      )}
    </main>
  );
}
