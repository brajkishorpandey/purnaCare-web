'use client';

import { FormEvent, Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { api, setSession } from '@/lib/api';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState('');
  const registered = params.get('registered') === '1';
  const verified = params.get('verified') === '1';

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ accessToken: string; refreshToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
        }),
      });
      setSession(result.accessToken, result.refreshToken);
      router.push('/dashboard/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-3xl">Sign in</h1>
      {registered ? (
        <p className="mt-3 rounded-lg bg-[var(--bg)] p-3 text-sm">
          Account created. Verify your email, then sign in to complete your profile.
        </p>
      ) : null}
      {verified ? (
        <p className="mt-3 rounded-lg bg-[var(--bg)] p-3 text-sm">
          Email verified. Sign in to complete your profile.
        </p>
      ) : null}
      <label className="mt-6 block text-sm">Email</label>
      <input name="email" type="email" required className="mt-1 w-full rounded-lg border px-3 py-2" />
      <label className="mt-4 block text-sm">Password</label>
      <input name="password" type="password" required className="mt-1 w-full rounded-lg border px-3 py-2" />
      {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
      <button className="mt-6 w-full rounded-full bg-[var(--brand)] py-3 text-white">Sign in</button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main>
      <SiteHeader />
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
