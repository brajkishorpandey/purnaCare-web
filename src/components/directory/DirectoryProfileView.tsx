'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ShareBar } from '@/components/directory/ShareBar';
import {
  ProfileTranslationBar,
  TranslatedProfileFields,
} from '@/components/directory/ProfileTranslationBar';
import { StarDisplay, StarPicker } from '@/components/directory/StarRating';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { api, getToken } from '@/lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type ReviewReply = {
  id: string;
  comment: string;
  status: string;
  createdAt: string;
  author: { id: string; displayName: string; isProfileOwner: boolean };
};

type Review = {
  id: string;
  rating: number;
  comment: string;
  status: string;
  createdAt: string;
  author: { id: string; displayName: string };
  replies: ReviewReply[];
};

type ProfilePayload = {
  requiresLogin: boolean;
  isOwner: boolean;
  isSaved?: boolean;
  canEnquire?: boolean;
  canReview: boolean;
  profile: {
    id: string;
    originalLanguage?: string;
    isFeatured: boolean;
    isVerifiedBadge?: boolean;
    verifiedBadgeNote?: string | null;
    credentialStatus?: string;
    displayName?: string;
    roleLabel?: string;
    profession?: string;
    primarySpecialty?: string | null;
    experienceYears?: number | null;
    bio?: string | null;
    languages?: string | null;
    ratingAvg?: number;
    ratingCount?: number;
    avatarKey?: string | null;
    hasPhoto?: boolean;
    phoneState?: string;
    phoneDisplay?: string | null;
    alternatePhoneDisplay?: string | null;
    emailState?: string;
    emailDisplay?: string | null;
    location?: {
      city?: string | null;
      district?: string | null;
      state?: string | null;
      country?: string | null;
      addressLine1?: string | null;
      addressLine2?: string | null;
      postalCode?: string | null;
    };
  };
  categories: Array<{
    code: string;
    label: string;
    fields: Array<{ fieldKey: string; label: string; value: unknown }>;
  }>;
  reviews: Review[];
  ratingBreakdown: Record<string, number>;
  myReview: { id: string; rating: number; comment: string } | null;
  config: { allowComments: boolean; allowRatings: boolean };
};

export function DirectoryProfileView({
  profileIdProp,
}: {
  profileIdProp?: string;
}) {
  const params = useParams<{ id?: string }>();
  const id = profileIdProp || params.id || '';
  const { locale, t, href } = useLocale();
  const [data, setData] = useState<ProfilePayload | null>(null);
  const [translated, setTranslated] = useState<TranslatedProfileFields | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enqSubject, setEnqSubject] = useState('');
  const [enqMessage, setEnqMessage] = useState('');
  const [shareEmail, setShareEmail] = useState(false);
  const [sharePhone, setSharePhone] = useState(false);
  const [enqFeedback, setEnqFeedback] = useState('');
  const [enqError, setEnqError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const token = getToken();
      const res = await fetch(`${API_URL}/directory/profiles/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Profile not found');
      setData(json as ProfilePayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setTranslated(null);
  }, [locale, id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitReview(event: FormEvent) {
    event.preventDefault();
    setReviewErr('');
    setReviewMsg('');
    setSubmitting(true);
    try {
      const token = getToken();
      const res = await fetch(`${API_URL}/directory/profiles/${id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ rating, comment }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Could not post review');
      setComment('');
      setReviewMsg('Thank you! Your rating and comment have been published.');
      await load();
    } catch (err) {
      setReviewErr(err instanceof Error ? err.message : 'Could not post review');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleSaved() {
    if (!data) return;
    try {
      if (data.isSaved) {
        await api(`/me/saved-providers/${id}`, { method: 'DELETE' });
      } else {
        await api(`/me/saved-providers/${id}`, {
          method: 'POST',
          body: JSON.stringify({}),
        });
      }
      await load();
    } catch (err) {
      setEnqError(err instanceof Error ? err.message : 'Unable to update shortlist');
    }
  }

  async function submitEnquiry(event: FormEvent) {
    event.preventDefault();
    setEnqError('');
    setEnqFeedback('');
    try {
      await api(`/directory/profiles/${id}/enquiries`, {
        method: 'POST',
        body: JSON.stringify({
          subject: enqSubject,
          message: enqMessage,
          shareSenderEmail: shareEmail,
          shareSenderPhone: sharePhone,
        }),
      });
      setEnqSubject('');
      setEnqMessage('');
      setShareEmail(false);
      setSharePhone(false);
      setEnquiryOpen(false);
      setEnqFeedback('Care enquiry sent! Track replies in Dashboard → Enquiries.');
    } catch (err) {
      setEnqError(err instanceof Error ? err.message : 'Could not send enquiry');
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center" style={{ color: 'var(--cms-muted)' }}>
        Loading profile…
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="cms-heading text-3xl font-semibold">Profile unavailable</h1>
        <p className="mt-3 text-sm" style={{ color: 'var(--cms-muted)' }}>
          {error || 'This member profile could not be found.'}
        </p>
        <Link
          href="/directory"
          className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--cms-primary)' }}
        >
          Back to Directory
        </Link>
      </main>
    );
  }

  const p = data.profile;
  const locSummary = [
    p.location?.city,
    p.location?.district,
    p.location?.state,
    p.location?.country,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link href="/directory" className="text-sm font-medium" style={{ color: 'var(--cms-primary)' }}>
        ← Back to Search Directory
      </Link>

      <section
        className="mt-5 border bg-white p-6 shadow-sm sm:p-8"
        style={{
          borderColor: 'var(--cms-border)',
          borderRadius: 'var(--cms-card-radius)',
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <ProfilePhoto
              profileId={p.id}
              hasPhoto={Boolean(p.hasPhoto)}
              avatarKey={p.avatarKey ?? null}
              alt={p.displayName || 'Profile photo'}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {p.isFeatured ? (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                    ★ Featured
                  </span>
                ) : null}
                <span
                  title={
                    p.verifiedBadgeNote ||
                    'Qualifications are self-declared; verify independently before engaging care.'
                  }
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                    p.isVerifiedBadge
                      ? 'bg-teal-100 text-teal-900'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {p.isVerifiedBadge
                    ? 'Self-Declared · Admin Checked'
                    : 'Self-Declared Credentials'}
                </span>
                {data.isOwner ? (
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-teal-800">
                    Your Profile
                  </span>
                ) : null}
              </div>
              <h1 className="cms-heading mt-1 text-3xl font-semibold sm:text-4xl">
                {p.displayName || 'Community Member'}
              </h1>
              {translated?.profession || p.profession || p.roleLabel ? (
                <p
                  className="mt-1 text-base font-medium"
                  style={{ color: 'var(--cms-primary)' }}
                >
                  {translated?.profession || p.profession || p.roleLabel}
                </p>
              ) : null}
              {locSummary ? (
                <p className="mt-1.5 text-sm" style={{ color: 'var(--cms-muted)' }}>
                  {locSummary}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2 text-left sm:text-right">
            {p.ratingAvg !== undefined ? (
              <StarDisplay rating={p.ratingAvg} count={p.ratingCount} size={18} />
            ) : null}
            {p.experienceYears !== undefined && p.experienceYears !== null ? (
              <p className="text-sm font-medium" style={{ color: 'var(--cms-muted)' }}>
                {p.experienceYears}+ years experience
              </p>
            ) : null}
          </div>
        </div>

        <div
          className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <ShareBar
            path={href(`/directory/${p.id}`)}
            title={`${p.displayName || 'Care Provider'} (${p.profession || p.roleLabel || 'PurnaCare'})`}
            compact
          />
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={href('/safety')}
              className="rounded-full border px-3.5 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--cms-border)',
                color: 'var(--cms-muted)',
              }}
            >
              {t.nav.safety}
            </Link>
            {!data.requiresLogin && !data.isOwner ? (
              <button
                type="button"
                onClick={toggleSaved}
                className="rounded-full border px-4 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: data.isSaved
                    ? 'var(--cms-primary)'
                    : 'var(--cms-border)',
                  color: data.isSaved ? 'var(--cms-primary-dark)' : undefined,
                }}
              >
                {data.isSaved
                  ? `♥ ${t.directory.savedShortlist}`
                  : `♡ ${t.directory.saveShortlist}`}
              </button>
            ) : null}
            {data.canEnquire ? (
              <button
                type="button"
                onClick={() => setEnquiryOpen((prev) => !prev)}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                {enquiryOpen ? '✕' : t.directory.sendEnquiryBtn}
              </button>
            ) : null}
          </div>
        </div>

        {/* Layer 2 On-Demand User Content Translation with Database Caching */}
        <div className="mt-5">
          <ProfileTranslationBar
            profileId={p.id}
            originalLanguage={p.originalLanguage || 'en'}
            token={getToken()}
            onTranslatedChange={(active, fields) =>
              setTranslated(active ? fields : null)
            }
          />
        </div>

        {enqError ? (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
            {enqError}
          </p>
        ) : null}
        {enqFeedback ? (
          <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
            {enqFeedback}
          </p>
        ) : null}

        {enquiryOpen && data.canEnquire ? (
          <form
            onSubmit={submitEnquiry}
            className="mt-4 space-y-3 rounded-2xl border p-5"
            style={{
              backgroundColor: 'var(--cms-tint)',
              borderColor: 'var(--cms-border)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">
                Send Direct Care Enquiry to {p.displayName || 'Provider'}
              </h2>
              <span className="text-[11px]" style={{ color: 'var(--cms-muted)' }}>
                Privacy notice: Do not include medical reports, ID numbers, passwords, or payment details.
              </span>
            </div>
            <input
              required
              minLength={3}
              maxLength={140}
              value={enqSubject}
              onChange={(e) => setEnqSubject(e.target.value)}
              placeholder="Subject (e.g. Post-op home nursing availability in April)"
              className="w-full rounded-xl border bg-white px-3.5 py-2 text-sm"
              style={{ borderColor: 'var(--cms-border)' }}
            />
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={enqMessage}
              onChange={(e) => setEnqMessage(e.target.value)}
              placeholder="Describe your general timeline, location, and questions…"
              className="w-full rounded-xl border bg-white px-3.5 py-2 text-sm"
              style={{ borderColor: 'var(--cms-border)' }}
            />
            <div className="flex flex-wrap gap-5 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={shareEmail}
                  onChange={(e) => setShareEmail(e.target.checked)}
                />
                Share my email address with this provider
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={sharePhone}
                  onChange={(e) => setSharePhone(e.target.checked)}
                />
                Share my mobile number with this provider
              </label>
            </div>
            <button
              type="submit"
              className="rounded-full px-5 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--cms-primary)' }}
            >
              Send Enquiry
            </button>
          </form>
        ) : null}

        {data.requiresLogin ? (
          <div
            className="mt-8 rounded-2xl border p-8 text-center"
            style={{
              backgroundColor: 'var(--cms-tint)',
              borderColor: 'var(--cms-border)',
            }}
          >
            <h2 className="cms-heading text-2xl font-semibold">
              {t.directory.loginGateTitle}
            </h2>
            <p
              className="mx-auto mt-2 max-w-lg text-sm leading-relaxed"
              style={{ color: 'var(--cms-muted)' }}
            >
              {t.directory.loginGateSubtitle}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={`${href('/auth/login')}?next=${encodeURIComponent(
                  href(`/directory/${p.id}`),
                )}`}
                className="rounded-full px-6 py-3 text-sm font-semibold text-white"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                {t.nav.signIn}
              </Link>
              <Link
                href={href('/auth/sign-up')}
                className="rounded-full border bg-white px-6 py-3 text-sm font-semibold"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                {t.nav.joinFree}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="space-y-4 md:col-span-2">
              {translated?.bio || p.bio ? (
                <div>
                  <h2
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--cms-primary)' }}
                  >
                    About
                  </h2>
                  <p
                    className="mt-2 whitespace-pre-line text-sm leading-relaxed"
                    style={{ color: 'var(--cms-muted)' }}
                  >
                    {translated?.bio || p.bio}
                  </p>
                </div>
              ) : null}

              {translated?.languages || p.languages ? (
                <div>
                  <h2
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--cms-primary)' }}
                  >
                    Languages
                  </h2>
                  <p className="mt-1 text-sm">
                    {translated?.languages || p.languages}
                  </p>
                </div>
              ) : null}

              {(translated && translated.categories.length > 0
                ? translated.categories
                : data.categories
              ).map((cat) => (
                <div
                  key={cat.code}
                  className="rounded-2xl border p-5"
                  style={{ borderColor: 'var(--cms-border)', backgroundColor: 'var(--cms-bg)' }}
                >
                  <h3 className="text-sm font-semibold">{cat.label}</h3>
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                    {cat.fields.map((field) => (
                      <div key={field.fieldKey}>
                        <dt className="text-xs font-medium" style={{ color: 'var(--cms-muted)' }}>
                          {field.label}
                        </dt>
                        <dd className="mt-0.5 text-sm font-medium">
                          {Array.isArray(field.value)
                            ? field.value.join(', ')
                            : typeof field.value === 'boolean'
                              ? field.value
                                ? 'Yes'
                                : 'No'
                              : String(field.value ?? '—')}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            <aside className="space-y-4">
              <div
                className="rounded-2xl border p-5"
                style={{ borderColor: 'var(--cms-border)', backgroundColor: 'var(--cms-bg)' }}
              >
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--cms-primary)' }}>
                  Contact & Privacy
                </h2>
                <div className="mt-3 space-y-3 text-sm">
                  <div>
                    <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>Mobile</p>
                    <p className="font-medium">
                      {p.phoneDisplay
                        ? p.phoneDisplay
                        : p.phoneState === 'HIDDEN'
                          ? 'Hidden by member'
                          : p.phoneState === 'HIDDEN_BY_ADMIN'
                            ? 'Hidden by platform settings'
                            : 'Not provided'}
                    </p>
                    {p.phoneState === 'MASKED' && p.phoneDisplay ? (
                      <p className="text-[11px]" style={{ color: 'var(--cms-muted)' }}>
                        Masked for member privacy
                      </p>
                    ) : null}
                  </div>
                  {p.alternatePhoneDisplay ? (
                    <div>
                      <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>Alternate Phone</p>
                      <p className="font-medium">{p.alternatePhoneDisplay}</p>
                    </div>
                  ) : null}
                  <div>
                    <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>Email</p>
                    <p className="font-medium">
                      {p.emailDisplay || 'Hidden for privacy'}
                    </p>
                  </div>
                  {p.location?.addressLine1 ? (
                    <div>
                      <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>Address</p>
                      <p className="font-medium">
                        {[p.location.addressLine1, p.location.addressLine2, p.location.postalCode]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>
                  ) : null}
                </div>
                {data.isOwner ? (
                  <Link
                    href="/dashboard/profile"
                    className="mt-4 inline-block text-xs font-semibold underline"
                    style={{ color: 'var(--cms-primary)' }}
                  >
                    Manage my privacy & phone masking →
                  </Link>
                ) : null}
              </div>

              <div
                className="rounded-2xl border p-5"
                style={{ borderColor: 'var(--cms-border)', backgroundColor: 'var(--cms-bg)' }}
              >
                <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--cms-primary)' }}>
                  Rating Breakdown
                </h2>
                <div className="mt-3 space-y-1.5 text-xs">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = data.ratingBreakdown[String(star)] || 0;
                    const pct = p.ratingCount ? Math.round((count / p.ratingCount) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2">
                        <span className="w-6 font-medium">{star}★</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-amber-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right" style={{ color: 'var(--cms-muted)' }}>
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>

      {!data.requiresLogin ? (
        <section className="mt-8 space-y-5">
          <h2 className="cms-heading text-3xl font-semibold">
            Ratings & Comments ({data.reviews.length})
          </h2>

          {data.canReview ? (
            <form
              onSubmit={submitReview}
              className="space-y-4 border bg-white p-6 shadow-sm"
              style={{
                borderColor: 'var(--cms-border)',
                borderRadius: 'var(--cms-card-radius)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold">Rate & share respectful feedback</h3>
                <span className="text-xs" style={{ color: 'var(--cms-muted)' }}>
                  Ratings cannot be changed after submitting
                </span>
              </div>
              <StarPicker value={rating} onChange={setRating} />
              <textarea
                required
                minLength={5}
                maxLength={1500}
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe your experience respectfully. Abusive or sexual terms are automatically blocked."
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                style={{ borderColor: 'var(--cms-border)' }}
              />
              {reviewErr ? <p className="text-sm font-medium text-red-700">{reviewErr}</p> : null}
              {reviewMsg ? <p className="text-sm font-medium text-emerald-800">{reviewMsg}</p> : null}
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                {submitting ? 'Posting…' : 'Submit Rating & Comment'}
              </button>
            </form>
          ) : data.myReview ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              You already rated this profile ({data.myReview.rating}★). Ratings are locked and cannot be changed, though you can request an admin review on any comment below.
            </div>
          ) : null}

          <div className="space-y-4">
            {data.reviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                isProfileOwner={data.isOwner}
                allowComments={data.config.allowComments}
                onChanged={load}
              />
            ))}
            {!data.reviews.length ? (
              <div
                className="rounded-2xl border border-dashed bg-white p-8 text-center text-sm"
                style={{ borderColor: 'var(--cms-border)', color: 'var(--cms-muted)' }}
              >
                No ratings or comments yet.
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function ReviewCard({
  review,
  isProfileOwner,
  allowComments,
  onChanged,
}: {
  review: Review;
  isProfileOwner: boolean;
  allowComments: boolean;
  onChanged: () => Promise<void>;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagTarget, setFlagTarget] = useState<{
    type: 'REVIEW' | 'REPLY';
    id: string;
  }>({ type: 'REVIEW', id: review.id });
  const [flagReason, setFlagReason] = useState('INACCURATE_INFO');
  const [flagDetails, setFlagDetails] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function postReply(event: FormEvent) {
    event.preventDefault();
    setErr('');
    setMsg('');
    const token = getToken();
    const res = await fetch(`${API_URL}/directory/reviews/${review.id}/replies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ comment: replyText }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(json.message || 'Could not post counter-comment');
      return;
    }
    setReplyText('');
    setReplyOpen(false);
    setMsg('Counter-comment posted.');
    await onChanged();
  }

  async function sendFlag(event: FormEvent) {
    event.preventDefault();
    setErr('');
    setMsg('');
    const token = getToken();
    const res = await fetch(`${API_URL}/directory/moderation-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        targetType: flagTarget.type,
        ...(flagTarget.type === 'REVIEW'
          ? { reviewId: flagTarget.id }
          : { replyId: flagTarget.id }),
        reason: flagReason,
        details: flagDetails,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(json.message || 'Could not submit review request');
      return;
    }
    setFlagOpen(false);
    setFlagDetails('');
    setMsg('Sent to administrators for review.');
  }

  return (
    <article
      className="space-y-3 border bg-white p-5 shadow-sm"
      style={{
        borderColor: 'var(--cms-border)',
        borderRadius: 'var(--cms-card-radius)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <StarDisplay rating={review.rating} size={15} />
          <span className="text-sm font-semibold">{review.author.displayName}</span>
        </div>
        <span className="text-xs" style={{ color: 'var(--cms-muted)' }}>
          {new Date(review.createdAt).toLocaleDateString()}
        </span>
      </div>
      <p className="text-sm leading-relaxed">{review.comment}</p>

      {review.replies.length ? (
        <div
          className="ml-4 space-y-2 border-l-2 pl-4 pt-1"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          {review.replies.map((rep) => (
            <div key={rep.id} className="rounded-xl p-3 text-sm" style={{ backgroundColor: 'var(--cms-bg)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{rep.author.displayName}</span>
                  {rep.author.isProfileOwner ? (
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold uppercase text-teal-900">
                      Profile Owner Response
                    </span>
                  ) : null}
                  <span style={{ color: 'var(--cms-muted)' }}>
                    {new Date(rep.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {getToken() ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFlagTarget({ type: 'REPLY', id: rep.id });
                      setFlagOpen(true);
                    }}
                    className="font-medium hover:underline"
                    style={{ color: 'var(--cms-muted)' }}
                  >
                    Request admin review
                  </button>
                ) : null}
              </div>
              <p className="mt-1">{rep.comment}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3 pt-1 text-xs">
        {isProfileOwner && allowComments ? (
          <button
            type="button"
            onClick={() => setReplyOpen((prev) => !prev)}
            className="font-semibold hover:underline"
            style={{ color: 'var(--cms-primary)' }}
          >
            {replyOpen ? 'Cancel counter-comment' : 'Write counter-comment'}
          </button>
        ) : null}
        {getToken() ? (
          <button
            type="button"
            onClick={() => {
              setFlagTarget({ type: 'REVIEW', id: review.id });
              setFlagOpen((prev) => !prev);
            }}
            className="font-medium hover:underline"
            style={{ color: 'var(--cms-muted)' }}
          >
            {flagOpen && flagTarget.type === 'REVIEW'
              ? 'Cancel request'
              : 'Request admin review'}
          </button>
        ) : null}
      </div>

      {err ? <p className="text-xs font-medium text-red-700">{err}</p> : null}
      {msg ? <p className="text-xs font-medium text-emerald-800">{msg}</p> : null}

      {replyOpen ? (
        <form onSubmit={postReply} className="space-y-2 rounded-xl p-3" style={{ backgroundColor: 'var(--cms-bg)' }}>
          <textarea
            required
            minLength={2}
            maxLength={1500}
            rows={2}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a respectful counter-comment (rating cannot be modified)."
            className="w-full rounded-lg border bg-white px-3 py-2 text-sm"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <button
            type="submit"
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--cms-primary)' }}
          >
            Post Counter-Comment
          </button>
        </form>
      ) : null}

      {flagOpen ? (
        <form onSubmit={sendFlag} className="space-y-2 rounded-xl p-3" style={{ backgroundColor: 'var(--cms-bg)' }}>
          <select
            value={flagReason}
            onChange={(e) => setFlagReason(e.target.value)}
            className="w-full rounded-lg border bg-white px-3 py-1.5 text-xs"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <option value="INACCURATE_INFO">Inaccurate / unfair review</option>
            <option value="FAKE_REVIEW">Fake review</option>
            <option value="ABUSE_OR_HARASSMENT">Abuse or harassment</option>
            <option value="SEXUAL_CONTENT">Sexual content</option>
            <option value="SPAM">Spam</option>
            <option value="PRIVACY_LEAK">Privacy / personal data leak</option>
            <option value="OTHER">Other</option>
          </select>
          <textarea
            rows={2}
            value={flagDetails}
            onChange={(e) => setFlagDetails(e.target.value)}
            placeholder="Optional explanation for administrators"
            className="w-full rounded-lg border bg-white px-3 py-1.5 text-xs"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <button
            type="submit"
            className="rounded-full border px-4 py-1.5 text-xs font-semibold"
            style={{ borderColor: 'var(--cms-primary)', color: 'var(--cms-primary-dark)' }}
          >
            Send to Admin Review
          </button>
        </form>
      ) : null}
    </article>
  );
}

function ProfilePhoto({
  profileId,
  hasPhoto,
  avatarKey,
  alt,
}: {
  profileId: string;
  hasPhoto: boolean;
  avatarKey: string | null;
  alt: string;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!hasPhoto) {
      setBlobUrl(null);
      return;
    }
    let active = true;
    let created: string | null = null;
    const token = getToken();
    fetch(`${API_URL}/directory/profiles/${profileId}/photo`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!active || !blob) return;
        created = URL.createObjectURL(blob);
        setBlobUrl(created);
      })
      .catch(() => {});
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [profileId, hasPhoto]);

  if (blobUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={blobUrl}
        alt={alt}
        className="h-20 w-20 rounded-2xl border object-cover"
        style={{ borderColor: 'var(--cms-border)' }}
      />
    );
  }
  if (avatarKey) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/avatars/${avatarKey}.svg`}
        alt=""
        className="h-20 w-20 rounded-2xl border"
        style={{ borderColor: 'var(--cms-border)' }}
      />
    );
  }
  return null;
}

export default function DirectoryProfilePage() {
  return <DirectoryProfileView />;
}
