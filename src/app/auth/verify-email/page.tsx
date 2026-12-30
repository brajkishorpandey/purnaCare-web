'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { api } from '@/lib/api';

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [message, setMessage] = useState('Verifying your email…');
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!token) {
      setMessage('Verification token is missing.');
      return;
    }
    api<{ message: string }>(`/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((result) => {
        setOk(true);
        setMessage(result.message);
      })
      .catch((err) => setMessage(err instanceof Error ? err.message : 'Verification failed'));
  }, [token]);

  return (
    <section className="mx-auto mt-10 max-w-xl rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-3xl">Email verification</h1>
      <p className="mt-3">{message}</p>
      {ok ? (
        <Link href="/auth/login?verified=1" className="mt-6 inline-block rounded-full bg-[var(--brand)] px-6 py-3 text-white">
          Sign in and complete profile
        </Link>
      ) : null}
    </section>
  );
}

export default function VerifyEmailPage() {
  return (
    <main>
      <SiteHeader />
      <Suspense>
        <VerifyEmailContent />
      </Suspense>
    </main>
  );
}
