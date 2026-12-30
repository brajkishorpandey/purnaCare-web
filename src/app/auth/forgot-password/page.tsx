'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api<{
        success: boolean;
        message: string;
        resetUrl?: string;
      }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      });
      setSubmitted(true);
      setMessage(res.message);
      setDevResetUrl(res.resetUrl || null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send password reset email',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const relativeDevHref = devResetUrl
    ? devResetUrl.replace(/^https?:\/\/[^/]+/i, '')
    : null;

  return (
    <main className="px-4 pb-16 pt-10">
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
          Account Recovery
        </span>
        <h1 className="cms-heading mt-3 text-2xl font-bold sm:text-3xl">
          Reset your password
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--cms-muted)' }}>
          Enter the email address connected to your PurnaCare account and we’ll
          send a secure 30-minute reset link.
        </p>

        {submitted ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-semibold">Check your email inbox</p>
              <p className="mt-1">{message}</p>
            </div>

            {relativeDevHref ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <p className="font-semibold">Local Dev Email Preview:</p>
                <p className="mt-1">
                  Open your password reset link directly while local SMTP is off:
                </p>
                <Link
                  href={relativeDevHref}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  Choose New Password →
                </Link>
              </div>
            ) : null}

            <div className="flex items-center justify-between pt-2 text-sm">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setDevResetUrl(null);
                }}
                className="font-medium hover:underline"
                style={{ color: 'var(--cms-muted)' }}
              >
                Try another email
              </button>
              <Link
                href="/auth/login"
                className="font-semibold hover:underline"
                style={{ color: 'var(--cms-primary)' }}
              >
                Back to Sign in →
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6">
            <label
              htmlFor="forgot-email"
              className="block text-sm font-medium"
            >
              Registered email address
            </label>
            <input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--cms-primary)] focus:ring-2 focus:ring-[var(--cms-primary)]/15"
              style={{ borderColor: 'var(--cms-border)' }}
            />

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
              {submitting ? 'Sending reset link…' : 'Send Password Reset Link'}
            </button>

            <div className="mt-5 text-center text-sm">
              <Link
                href="/auth/login"
                className="font-semibold hover:underline"
                style={{ color: 'var(--cms-primary)' }}
              >
                ← Back to Sign in
              </Link>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
