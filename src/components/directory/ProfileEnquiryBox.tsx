'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { clearSession, getToken } from '@/lib/api';
import { EnquiryLoginModal } from '@/components/directory/EnquiryLoginModal';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type EnquiryResult = {
  ok: boolean;
  enquiryId: string | null;
  recipientName: string;
  recipientEmail: string;
  emailDelivered: boolean;
  senderProfileUrl: string | null;
  emailPreview?: string;
};

type CaptchaPayload = {
  captchaId: string;
  imageDataUrl: string;
  expiresInSeconds: number;
};

export function ProfileEnquiryBox({
  profileId,
  recipientName,
  recipientEmail,
}: {
  profileId: string;
  recipientName: string;
  recipientEmail?: string | null;
}) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loggedInEmail, setLoggedInEmail] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [senderCountry, setSenderCountry] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [captcha, setCaptcha] = useState<CaptchaPayload | null>(null);
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<EnquiryResult | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const loadCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const res = await fetch(`${API_URL}/directory/enquiry-captcha`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as CaptchaPayload;
      setCaptcha(data);
      setCaptchaCode('');
    } catch {
      // Keep UI usable; user can click refresh
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  const hydrateSenderProfile = useCallback(async (token: string) => {
    try {
      const res = await fetch(`${API_URL}/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (res.status === 401) {
          clearSession();
          setIsLoggedIn(false);
          setLoggedInEmail('');
        }
        return;
      }
      const me = await res.json();
      setIsLoggedIn(true);
      setLoggedInEmail(me.email || '');
      setSenderName((prev) => prev || me.displayName || '');
      setSenderEmail((prev) => prev || me.email || '');
      setSenderPhone((prev) => prev || me.phoneE164 || '');
      const loc = [me.cityName, me.countryCode].filter(Boolean).join(', ');
      setSenderCountry((prev) => prev || loc);
    } catch {
      // Ignore transient profile hydration failure
    }
  }, []);

  useEffect(() => {
    void loadCaptcha();
    const token = getToken();
    if (!token) {
      setIsLoggedIn(false);
      return;
    }
    setIsLoggedIn(true);
    void hydrateSenderProfile(token);
  }, [hydrateSenderProfile, loadCaptcha]);

  async function sendWithToken(token: string) {
    if (!captcha?.captchaId || captchaCode.trim().length < 4) {
      setError('Please enter the security code (CAPTCHA) shown above.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(
        `${API_URL}/directory/profiles/${profileId}/public-enquiry`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            senderName: senderName.trim(),
            senderEmail: senderEmail.trim(),
            senderPhone: senderPhone.trim() || undefined,
            senderCountry: senderCountry.trim() || undefined,
            subject: subject.trim(),
            message: message.trim(),
            shareSenderEmail: true,
            shareSenderPhone: Boolean(senderPhone.trim()),
            captchaId: captcha.captchaId,
            captchaCode: captchaCode.trim().toUpperCase(),
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        clearSession();
        setIsLoggedIn(false);
        setLoggedInEmail('');
        setLoginOpen(true);
        return;
      }
      // CAPTCHA is single-use server-side; always refresh after every attempt
      void loadCaptcha();
      if (!res.ok) {
        throw new Error(data.message || 'Could not send enquiry.');
      }
      setResult(data as EnquiryResult);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!consentChecked) {
      setError(
        'Please confirm your consent to share your contact details with this institution before sending.',
      );
      return;
    }
    if (!captcha?.captchaId || captchaCode.trim().length < 4) {
      setError('Please enter the security code (CAPTCHA) shown above.');
      return;
    }

    const token = getToken();
    if (!token) {
      // Prompt username/password login popup before sending email enquiry
      setLoginOpen(true);
      return;
    }

    await sendWithToken(token);
  }

  async function handleAuthenticated(accessToken: string) {
    setLoginOpen(false);
    setIsLoggedIn(true);
    await hydrateSenderProfile(accessToken);
    await sendWithToken(accessToken);
  }

  return (
    <section
      id="enquiry-box"
      className="scroll-mt-24 rounded-2xl border bg-white p-5 shadow-md"
      style={{ borderColor: 'var(--cms-primary)' }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p
            className="text-[11px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--cms-primary)' }}
          >
            Direct Email Enquiry · 0% Commission
          </p>
          <h2 className="mt-0.5 text-base font-bold text-slate-900">
            Send Enquiry to {recipientName}
          </h2>
          {recipientEmail ? (
            <p className="mt-0.5 text-[11px]" style={{ color: 'var(--cms-muted)' }}>
              Delivered to:{' '}
              <span className="font-semibold text-slate-700">
                {recipientEmail}
              </span>
            </p>
          ) : null}
          <p
            className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
              isLoggedIn
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
            }`}
          >
            {isLoggedIn
              ? `✓ Signed in${loggedInEmail ? ` as ${loggedInEmail}` : ''}`
              : '🔒 Login & CAPTCHA required to send email'}
          </p>
        </div>
      </div>

      {result ? (
        <div className="mt-4 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
          <p className="font-bold">
            ✓ Enquiry sent to {result.recipientName}!
          </p>
          <p>
            Sent to <strong>{result.recipientEmail}</strong> with your details
            {result.senderProfileUrl ? ' and your PurnaCare profile link' : ''},
            signed by <strong>PurnaCare</strong>.
          </p>
          {!result.emailDelivered ? (
            <p className="text-[11px] text-emerald-800">
              Local dev note: SMTP is not configured on this machine, so the
              email was logged by the backend instead of hitting an external
              inbox.
            </p>
          ) : null}
          {result.emailPreview ? (
            <div>
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                className="font-semibold underline"
              >
                {showPreview ? 'Hide Email Preview' : 'View Sent Email Preview'}
              </button>
              {showPreview ? (
                <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border border-emerald-200 bg-white p-2.5 font-mono text-[10px] text-slate-800">
                  {result.emailPreview}
                </pre>
              ) : null}
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setResult(null);
              void loadCaptcha();
            }}
            className="mt-1 inline-block rounded-full border border-emerald-400 bg-white px-3 py-1 font-semibold text-emerald-900"
          >
            Send another enquiry
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 space-y-2.5">
          <input
            required
            minLength={2}
            maxLength={120}
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="Your Full Name *"
            className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <input
            required
            type="email"
            maxLength={160}
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            placeholder="Your Email Address *"
            className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              maxLength={40}
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="Phone / WhatsApp"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[var(--cms-primary)]"
              style={{ borderColor: 'var(--cms-border)' }}
            />
            <input
              maxLength={80}
              value={senderCountry}
              onChange={(e) => setSenderCountry(e.target.value)}
              placeholder="City / Country"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[var(--cms-primary)]"
              style={{ borderColor: 'var(--cms-border)' }}
            />
          </div>
          <input
            required
            minLength={3}
            maxLength={140}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enquiry Subject (e.g., Knee Replacement Estimate) *"
            className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <textarea
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your treatment question, preferred dates, or request a callback / visa letter…"
            className="w-full rounded-xl border px-3 py-2 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />

          {/* Server-side Single-Use Security CAPTCHA */}
          <div
            className="space-y-2 rounded-xl border bg-slate-50 p-3"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700">
                Security Verification (CAPTCHA) *
              </span>
              <button
                type="button"
                onClick={() => void loadCaptcha()}
                disabled={captchaLoading}
                className="text-[11px] font-semibold hover:underline disabled:opacity-50"
                style={{ color: 'var(--cms-primary)' }}
              >
                {captchaLoading ? 'Loading…' : '↻ Refresh'}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {captcha?.imageDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={captcha.imageDataUrl}
                  alt="Security verification code"
                  width={190}
                  height={58}
                  className="h-[52px] w-auto rounded-lg border border-blue-200 bg-white select-none"
                />
              ) : (
                <div className="flex h-[52px] w-[170px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white text-[11px] text-slate-400">
                  Loading code…
                </div>
              )}
              <input
                required
                minLength={4}
                maxLength={10}
                autoComplete="off"
                value={captchaCode}
                onChange={(e) => setCaptchaCode(e.target.value.toUpperCase())}
                placeholder="Enter code"
                aria-label="Enter CAPTCHA code"
                className="h-[52px] min-w-[115px] flex-1 rounded-xl border bg-white px-3 text-center font-mono text-sm font-bold tracking-[0.2em] uppercase outline-none focus:border-[var(--cms-primary)]"
                style={{ borderColor: 'var(--cms-border)' }}
              />
            </div>
          </div>

          <label
            className="flex items-start gap-2 rounded-xl border bg-slate-50 p-2.5 text-[10px] leading-relaxed text-slate-600"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <input
              type="checkbox"
              required
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 shrink-0 accent-[var(--cms-primary)]"
            />
            <span>
              I consent to share my contact details and enquiry directly with{' '}
              <strong>{recipientName}</strong>.{' '}
              {isLoggedIn
                ? 'My PurnaCare member link will be included.'
                : 'You will be prompted to sign in before sending; your PurnaCare member link will be included.'}{' '}
              I will NOT include passport numbers, payment card info, passwords,
              or confidential medical attachments.
            </span>
          </label>

          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            style={{ backgroundColor: 'var(--cms-primary)' }}
          >
            {submitting ? 'Sending Enquiry…' : '✉ Send Enquiry to Email'}
          </button>
        </form>
      )}

      <EnquiryLoginModal
        open={loginOpen}
        recipientName={recipientName}
        onClose={() => setLoginOpen(false)}
        onAuthenticated={(tok) => void handleAuthenticated(tok)}
      />
    </section>
  );
}
