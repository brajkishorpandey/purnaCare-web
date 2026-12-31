'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import {
  api,
  getRememberedEmail,
  setRememberedEmail,
  setSession,
} from '@/lib/api';

type LoginChallengeResponse = {
  requiresTwoFactor?: boolean;
  challengeId?: string;
  emailMasked?: string;
  rememberMe?: boolean;
  resendCooldownSeconds?: number;
  message?: string;
  devOtp?: string;
  accessToken?: string;
  refreshToken?: string;
};

type VerifyOtpResponse = {
  accessToken: string;
  refreshToken: string;
  rememberMe?: boolean;
};

export function EnquiryLoginModal({
  open,
  recipientName,
  onClose,
  onAuthenticated,
}: {
  open: boolean;
  recipientName: string;
  onClose: () => void;
  onAuthenticated: (accessToken: string) => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // 2FA Email OTP step
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [emailMasked, setEmailMasked] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!open) return;
    const saved = getRememberedEmail();
    if (saved) {
      setEmail((prev) => prev || saved);
      setRememberMe(true);
    }
    setError('');
    setInfo('');
    setChallengeId(null);
    setOtp('');
    setDevOtp(null);
    setCooldown(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  if (!open) return null;

  async function onCredentialsSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const result = await api<LoginChallengeResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe,
        }),
      });

      if (rememberMe) {
        setRememberedEmail(email);
      } else {
        setRememberedEmail(null);
      }

      if (result.requiresTwoFactor && result.challengeId) {
        setChallengeId(result.challengeId);
        setEmailMasked(result.emailMasked || email.trim());
        setOtp('');
        setDevOtp(result.devOtp || null);
        setCooldown(result.resendCooldownSeconds ?? 15);
        setInfo(
          result.message ||
            'Enter the 6-digit verification code sent to your email.',
        );
        return;
      }

      if (result.accessToken && result.refreshToken) {
        setSession(result.accessToken, result.refreshToken, rememberMe);
        onAuthenticated(result.accessToken);
        return;
      }

      throw new Error('Unexpected sign-in response. Please try again.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function onOtpSubmit(e: FormEvent) {
    e.preventDefault();
    if (!challengeId) return;
    const cleanOtp = otp.replace(/\D+/g, '');
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const result = await api<VerifyOtpResponse>('/auth/login/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          challengeId,
          otp: cleanOtp,
        }),
      });
      setSession(result.accessToken, result.refreshToken, rememberMe);
      onAuthenticated(result.accessToken);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Verification code failed.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function onResendOtp() {
    if (!challengeId || cooldown > 0) return;
    setError('');
    try {
      const res = await api<LoginChallengeResponse>('/auth/login/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ challengeId }),
      });
      setDevOtp(res.devOtp || null);
      setCooldown(res.resendCooldownSeconds ?? 15);
      setInfo(res.message || 'A new verification code has been sent.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend code.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to send enquiry"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border bg-white p-6 shadow-2xl"
        style={{ borderColor: 'var(--cms-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--cms-primary)' }}
            >
              {challengeId ? 'Two-Factor Verification' : 'Member Login Required'}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">
              {challengeId
                ? 'Enter Email Verification Code'
                : 'Sign in to send your enquiry'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {challengeId
                ? `We sent a 6-digit code to ${emailMasked}. Verify to send your enquiry to ${recipientName}.`
                : `To prevent fake email enquiries to ${recipientName}, please sign in with your PurnaCare email and password. Your enquiry message and CAPTCHA are saved.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login popup"
            className="rounded-full border px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            ✕
          </button>
        </div>

        {info ? (
          <p className="mt-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900">
            {info}
          </p>
        ) : null}

        {devOtp ? (
          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
            Local dev OTP: <span className="font-mono tracking-widest">{devOtp}</span>
          </p>
        ) : null}

        {error ? (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}

        {!challengeId ? (
          <form onSubmit={onCredentialsSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="enquiry-login-email"
                className="block text-[11px] font-semibold text-slate-700"
              >
                Email (Username)
              </label>
              <input
                id="enquiry-login-email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-[var(--cms-primary)]"
                style={{ borderColor: 'var(--cms-border)' }}
              />
            </div>

            <div>
              <label
                htmlFor="enquiry-login-password"
                className="block text-[11px] font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="enquiry-login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-[var(--cms-primary)]"
                style={{ borderColor: 'var(--cms-border)' }}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-700">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-[var(--cms-primary)]"
                />
                <span>Remember me</span>
              </label>
              <Link
                href="/auth/forgot-password"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold hover:underline"
                style={{ color: 'var(--cms-primary)' }}
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
              style={{ backgroundColor: 'var(--cms-primary)' }}
            >
              {submitting ? 'Signing in…' : 'Sign In & Send Enquiry'}
            </button>

            <p className="text-center text-xs text-slate-600">
              New to PurnaCare?{' '}
              <Link
                href="/auth/sign-up"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold hover:underline"
                style={{ color: 'var(--cms-primary)' }}
              >
                Create a free account
              </Link>
            </p>
          </form>
        ) : (
          <form onSubmit={onOtpSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="enquiry-login-otp"
                className="block text-[11px] font-semibold text-slate-700"
              >
                6-Digit Verification Code
              </label>
              <input
                id="enquiry-login-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                required
                maxLength={6}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D+/g, '').slice(0, 6))
                }
                placeholder="123456"
                className="mt-1 w-full rounded-xl border px-3 py-2.5 text-center font-mono text-lg font-bold tracking-[0.35em] outline-none focus:border-[var(--cms-primary)]"
                style={{ borderColor: 'var(--cms-border)' }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
              style={{ backgroundColor: 'var(--cms-primary)' }}
            >
              {submitting ? 'Verifying…' : 'Verify Code & Send Enquiry'}
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setChallengeId(null);
                  setOtp('');
                  setDevOtp(null);
                  setError('');
                }}
                className="font-semibold text-slate-600 hover:underline"
              >
                ← Back to login
              </button>
              <button
                type="button"
                disabled={cooldown > 0}
                onClick={() => void onResendOtp()}
                className="font-semibold hover:underline disabled:opacity-50"
                style={{ color: 'var(--cms-primary)' }}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
