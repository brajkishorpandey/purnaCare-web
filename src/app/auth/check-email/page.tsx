'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { api } from '@/lib/api';

function CheckEmailContent() {
  const params = useSearchParams();
  const email = params.get('email');
  const link = params.get('link');
  const [message, setMessage] = useState('');
  const [resentLink, setResentLink] = useState(link);

  return (
    <section className="mx-auto mt-10 max-w-xl rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-3xl">Verify your email</h1>
      <p className="mt-3 text-[var(--muted)]">
        We sent a verification link to {email || 'your email'}. Open that link to continue. After
        verification, sign in and complete your role profile.
      </p>
      {resentLink ? (
        <p className="mt-4 text-sm">
          Local development link:{' '}
          <a className="text-[var(--brand)] underline" href={resentLink}>
            Verify email
          </a>
        </p>
      ) : null}
      {email ? (
        <button
          className="mt-6 rounded-full border px-4 py-2 text-sm"
          type="button"
          onClick={async () => {
            const result = await api<{ message: string; verificationUrl?: string }>(
              '/auth/resend-verification',
              { method: 'POST', body: JSON.stringify({ email }) },
            );
            setMessage(result.message);
            if (result.verificationUrl) setResentLink(result.verificationUrl);
          }}
        >
          Resend verification email
        </button>
      ) : null}
      {message ? <p className="mt-3 text-sm">{message}</p> : null}
    </section>
  );
}

export default function CheckEmailPage() {
  return (
    <main>
      <SiteHeader />
      <Suspense>
        <CheckEmailContent />
      </Suspense>
    </main>
  );
}
