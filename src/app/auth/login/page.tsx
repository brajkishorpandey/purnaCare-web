'use client';

import Link from 'next/link';
import {
  ClipboardEvent,
  FormEvent,
  KeyboardEvent,
  Suspense,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
  expiresInSeconds?: number;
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

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // 2FA Email OTP state
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [emailMasked, setEmailMasked] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const registered = params.get('registered') === '1';
  const verified = params.get('verified') === '1';
  const passwordReset = params.get('reset') === '1';
  const rawNext = params.get('next') || '';
  const safeNext =
    rawNext.startsWith('/') &&
    !rawNext.startsWith('//') &&
    !rawNext.startsWith('/\\') &&
    !/[\u0000-\u001f]/.test(rawNext)
      ? rawNext
      : '/dashboard/profile';

  useEffect(() => {
    const saved = getRememberedEmail();
    if (saved) {
      setEmail(saved);
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function onCredentialsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
        setEmailMasked(result.emailMasked || email);
        setOtpDigits(['', '', '', '', '', '']);
        setDevOtp(result.devOtp || null);
        setCooldown(result.resendCooldownSeconds ?? 15);
        setInfo(
          result.message ||
            'Enter the 6-digit verification code sent to your email.',
        );
        window.setTimeout(() => otpRefs.current[0]?.focus(), 60);
        return;
      }

      if (result.accessToken && result.refreshToken) {
        setSession(result.accessToken, result.refreshToken, rememberMe);
        router.push(safeNext);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function submitOtpCode(codeToVerify: string) {
    if (!challengeId) return;
    if (!/^\d{6}$/.test(codeToVerify)) {
      setError('Enter the complete 6-digit verification code.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const result = await api<VerifyOtpResponse>('/auth/login/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          challengeId,
          otp: codeToVerify,
        }),
      });
      setSession(
        result.accessToken,
        result.refreshToken,
        result.rememberMe ?? rememberMe,
      );
      router.push(safeNext);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code');
    } finally {
      setSubmitting(false);
    }
  }

  async function onOtpFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitOtpCode(otpDigits.join(''));
  }

  async function onResendOtp() {
    if (!challengeId || cooldown > 0) return;
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const result = await api<LoginChallengeResponse>(
        '/auth/login/resend-otp',
        {
          method: 'POST',
          body: JSON.stringify({ challengeId }),
        },
      );
      setOtpDigits(['', '', '', '', '', '']);
      setDevOtp(result.devOtp || null);
      setCooldown(result.resendCooldownSeconds ?? 15);
      setInfo(
        result.message || 'A fresh 6-digit verification code has been sent.',
      );
      otpRefs.current[0]?.focus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend code');
    } finally {
      setSubmitting(false);
    }
  }

  function handleDigitChange(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      for (let i = 0; i < 6; i += 1) {
        next[i] = chars[i] ?? otpDigits[i] ?? '';
      }
      setOtpDigits(next);
      const focusIdx = Math.min(cleaned.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleDigitKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    event.preventDefault();
    const chars = pasted.slice(0, 6).split('');
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < 6; i += 1) {
      next[i] = chars[i] ?? '';
    }
    setOtpDigits(next);
    otpRefs.current[Math.min(chars.length, 5)]?.focus();
  }

  function fillDevOtp(code: string) {
    const chars = code.slice(0, 6).split('');
    setOtpDigits([
      chars[0] ?? '',
      chars[1] ?? '',
      chars[2] ?? '',
      chars[3] ?? '',
      chars[4] ?? '',
      chars[5] ?? '',
    ]);
  }

  return (
    <div className="mx-auto mt-8 grid max-w-5xl overflow-hidden rounded-3xl border bg-white shadow-xl lg:grid-cols-12" style={{ borderColor: 'var(--cms-border)' }}>
      {/* Left Trust & Global Community Panel */}
      <aside
        className="flex flex-col justify-between p-8 text-white sm:p-10 lg:col-span-5"
        style={{
          background:
            'linear-gradient(150deg, var(--cms-primary-dark) 0%, var(--cms-primary) 55%, var(--cms-secondary) 100%)',
        }}
      >
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            2-Step Email OTP Protected
          </span>
          <h2 className="cms-heading mt-5 text-2xl font-bold leading-snug sm:text-3xl">
            Trusted Healthcare Access Across 250 Countries
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Sign in securely to connect directly with doctors, hospitals,
            registered nurses, physiotherapists, and medical travel coordinators
            — 100% free with zero intermediary commissions.
          </p>

          <ul className="mt-7 space-y-4 text-sm text-white/90">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-xs font-bold text-emerald-200">
                ✓
              </span>
              <span>
                <strong className="font-semibold text-white">
                  Email OTP Two-Factor Security:
                </strong>{' '}
                Every sign-in verifies a one-time 6-digit code sent to your inbox.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-xs font-bold text-emerald-200">
                ✓
              </span>
              <span>
                <strong className="font-semibold text-white">
                  Privacy-First Contact Control:
                </strong>{' '}
                Keep your mobile number masked, hidden, or visible to members.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-xs font-bold text-emerald-200">
                ✓
              </span>
              <span>
                <strong className="font-semibold text-white">
                  Care Journeys & Shortlists:
                </strong>{' '}
                Save providers, send direct enquiries, and organize treatment plans.
              </span>
            </li>
          </ul>
        </div>

        <div className="mt-8 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-lg font-bold">250</p>
              <p className="text-[11px] text-white/75">Countries</p>
            </div>
            <div>
              <p className="text-lg font-bold">11</p>
              <p className="text-[11px] text-white/75">Care Roles</p>
            </div>
            <div>
              <p className="text-lg font-bold">$0</p>
              <p className="text-[11px] text-white/75">Free Forever</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Sign-In & 2FA OTP Form */}
      <div className="p-7 sm:p-10 lg:col-span-7">
        <div className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--cms-primary)' }}>
          <span
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
              !challengeId
                ? 'bg-[var(--cms-primary)] text-white'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {challengeId ? '✓' : '1'}
          </span>
          <span>Credentials</span>
          <span className="h-px w-8 bg-[var(--cms-border)]" />
          <span
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
              challengeId
                ? 'bg-[var(--cms-primary)] text-white'
                : 'border border-[var(--cms-border)] text-[var(--cms-muted)]'
            }`}
          >
            2
          </span>
          <span className={challengeId ? '' : 'text-[var(--cms-muted)]'}>
            Email OTP 2FA
          </span>
        </div>

        {!challengeId ? (
          <form onSubmit={onCredentialsSubmit} noValidate={false}>
            <h1 className="cms-heading text-3xl font-bold">Welcome back</h1>
            <p className="mt-1.5 text-sm" style={{ color: 'var(--cms-muted)' }}>
              Sign in to your PurnaCare healthcare account.
            </p>

            {registered ? (
              <p className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-sm text-sky-900">
                Account created. Verify your email first, then sign in here to
                complete your profile.
              </p>
            ) : null}
            {verified ? (
              <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
                Email verified! Sign in below to receive your 2FA verification
                code and complete your profile.
              </p>
            ) : null}
            {passwordReset ? (
              <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
                Your password has been updated. Sign in with your new password.
              </p>
            ) : null}

            <div className="mt-6">
              <label
                htmlFor="login-email"
                className="block text-sm font-medium"
              >
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="doctor@hospital.org"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--cms-primary)] focus:ring-2 focus:ring-[var(--cms-primary)]/15"
                style={{ borderColor: 'var(--cms-border)' }}
              />
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium"
                >
                  Password
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--cms-primary)' }}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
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
            </div>

            <div className="mt-4 flex items-start justify-between gap-3">
              <label
                htmlFor="login-remember"
                className="flex cursor-pointer items-start gap-2.5 text-sm"
              >
                <input
                  id="login-remember"
                  name="rememberMe"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[var(--cms-primary)]"
                />
                <span>
                  <span className="font-medium">Remember me for 30 days</span>
                  <span
                    className="block text-xs"
                    style={{ color: 'var(--cms-muted)' }}
                  >
                    Uncheck on shared clinic or hospital workstations.
                  </span>
                </span>
              </label>
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
                {error.toLowerCase().includes('verify your email') ? (
                  <div className="mt-1.5">
                    <Link
                      href={`/auth/check-email?email=${encodeURIComponent(email)}`}
                      className="font-semibold underline"
                    >
                      Resend verification email →
                    </Link>
                  </div>
                ) : null}
              </div>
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
              {submitting
                ? 'Sending 6-digit verification code…'
                : 'Continue with Email OTP →'}
            </button>

            <p
              className="mt-5 text-center text-sm"
              style={{ color: 'var(--cms-muted)' }}
            >
              Don&apos;t have an account yet?{' '}
              <Link
                href="/auth/sign-up"
                className="font-semibold hover:underline"
                style={{ color: 'var(--cms-primary)' }}
              >
                Create your free account
              </Link>
            </p>
          </form>
        ) : (
          <form onSubmit={onOtpFormSubmit}>
            <h1 className="cms-heading text-2xl font-bold sm:text-3xl">
              Two-Factor Email Verification
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--cms-muted)' }}>
              We sent a 6-digit one-time verification code to{' '}
              <strong className="font-semibold text-[var(--cms-ink)]">
                {emailMasked}
              </strong>
              . Valid for 10 minutes.
            </p>

            {info ? (
              <p className="mt-3 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-medium text-sky-900">
                {info}
              </p>
            ) : null}

            {devOtp ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                <span>
                  <strong>Local Dev Email Preview:</strong> Your 6-digit OTP is{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-sm font-bold tracking-widest text-amber-900">
                    {devOtp}
                  </code>
                </span>
                <button
                  type="button"
                  onClick={() => fillDevOtp(devOtp)}
                  className="rounded-full bg-amber-900 px-3 py-1 text-xs font-semibold text-white hover:opacity-90"
                >
                  Auto-fill OTP
                </button>
              </div>
            ) : null}

            <div className="mt-6">
              <label
                htmlFor="otp-digit-0"
                className="block text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--cms-muted)' }}
              >
                Enter 6-digit security code
              </label>
              <div className="mt-2.5 grid grid-cols-6 gap-2 sm:gap-3">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    id={`otp-digit-${index}`}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={6}
                    aria-label={`Verification code digit ${index + 1}`}
                    value={digit}
                    onChange={(event) =>
                      handleDigitChange(index, event.target.value)
                    }
                    onKeyDown={(event) => handleDigitKeyDown(index, event)}
                    onPaste={handleOtpPaste}
                    className="h-12 w-full rounded-xl border text-center text-lg font-bold outline-none transition focus:border-[var(--cms-primary)] focus:ring-2 focus:ring-[var(--cms-primary)]/20 sm:h-14 sm:text-xl"
                    style={{ borderColor: 'var(--cms-border)' }}
                  />
                ))}
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || otpDigits.join('').length !== 6}
              className="mt-6 w-full py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--cms-primary)',
                borderRadius: 'var(--cms-btn-radius)',
              }}
            >
              {submitting ? 'Verifying code…' : 'Verify OTP & Sign In'}
            </button>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <button
                type="button"
                onClick={() => {
                  setChallengeId(null);
                  setOtpDigits(['', '', '', '', '', '']);
                  setDevOtp(null);
                  setError('');
                  setInfo('');
                }}
                className="font-medium hover:underline"
                style={{ color: 'var(--cms-muted)' }}
              >
                ← Use a different email
              </button>

              <button
                type="button"
                disabled={cooldown > 0 || submitting}
                onClick={onResendOtp}
                className="font-semibold hover:underline disabled:opacity-50"
                style={{ color: 'var(--cms-primary)' }}
              >
                {cooldown > 0
                  ? `Resend code in ${cooldown}s`
                  : 'Resend 6-digit code'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="px-4 pb-16 pt-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
