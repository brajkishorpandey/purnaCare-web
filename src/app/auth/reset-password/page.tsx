'use client';

import Link from 'next/link';
import { FormEvent, Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';

function passwordStrength(pw: string): { score: number; label: string } {
  if (!pw) return { score: 0, label: 'Min 10 characters' };
  let score = 0;
  if (pw.length >= 10) score += 1;
  if (pw.length >= 14) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ['Too short', 'Fair', 'Good', 'Strong', 'Very strong'];
  return { score, label: labels[score] || 'Good' };
}

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const strength = passwordStrength(password);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('Missing reset token. Please request a new password reset link.');
      return;
    }
    if (password.length < 10) {
      setError('New password must be at least 10 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await api('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
      window.setTimeout(() => {
        router.push('/auth/login?reset=1');
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="mx-auto max-w-md rounded-3xl border bg-white p-8 shadow-lg"
      style={{ borderColor: 'var(--cms-border)' }}
    >
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
        style={{
          backgroundColor: 'var(--cms-tint)',
          color: 'var(--cms-primary-dark)',
        }}
      >
        Set New Password
      </span>
      <h1 className="cms-heading mt-3 text-2xl font-bold sm:text-3xl">
        Choose a new password
      </h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--cms-muted)' }}>
        Updating your password automatically signs out older active sessions for
        your safety.
      </p>

      {!token ? (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p>This password reset link is missing a valid security token.</p>
          <Link
            href="/auth/forgot-password"
            className="mt-3 inline-block font-semibold underline"
          >
            Request a new password reset link →
          </Link>
        </div>
      ) : done ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-semibold">Password updated!</p>
          <p className="mt-1">Redirecting you to sign in…</p>
          <Link
            href="/auth/login?reset=1"
            className="mt-3 inline-block font-semibold underline"
          >
            Continue to Sign in →
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-6">
          <div>
            <label
              htmlFor="reset-password"
              className="block text-sm font-medium"
            >
              New password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reset-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={10}
                placeholder="At least 10 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border py-2.5 pl-3.5 pr-16 text-sm outline-none transition focus:border-[var(--cms-primary)] focus:ring-2 focus:ring-[var(--cms-primary)]/15"
                style={{ borderColor: 'var(--cms-border)' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium hover:underline"
                style={{ color: 'var(--cms-muted)' }}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={`h-1.5 flex-1 rounded-full ${
                      strength.score >= bar
                        ? strength.score >= 3
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                        : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span
                className="text-xs font-medium"
                style={{ color: 'var(--cms-muted)' }}
              >
                {strength.label}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="reset-confirm-password"
              className="block text-sm font-medium"
            >
              Confirm new password
            </label>
            <input
              id="reset-confirm-password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={10}
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--cms-primary)] focus:ring-2 focus:ring-[var(--cms-primary)]/15"
              style={{ borderColor: 'var(--cms-border)' }}
            />
          </div>

          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
            style={{
              backgroundColor: 'var(--cms-primary)',
              borderRadius: 'var(--cms-btn-radius)',
            }}
          >
            {submitting ? 'Updating password…' : 'Save New Password'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="px-4 pb-16 pt-10">
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
