'use client';

import { FormEvent, useEffect, useState } from 'react';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export type ListingRequestType =
  | 'CLAIM_PROFILE'
  | 'REPORT_INACCURATE_INFO'
  | 'REQUEST_PHOTO_REMOVAL'
  | 'REQUEST_DELISTING';

export function ClaimListingModal({
  profileId,
  profileName,
  defaultType = 'CLAIM_PROFILE',
  open,
  onClose,
}: {
  profileId: string;
  profileName: string;
  defaultType?: ListingRequestType;
  open: boolean;
  onClose: () => void;
}) {
  const [requestType, setRequestType] =
    useState<ListingRequestType>(defaultType);
  const [requesterName, setRequesterName] = useState('');
  const [requesterEmail, setRequesterEmail] = useState('');
  const [organizationRole, setOrganizationRole] = useState('');
  const [details, setDetails] = useState('');
  const [authorityConfirmed, setAuthorityConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (open) {
      setRequestType(defaultType);
      setError('');
      setSuccessMsg('');
    }
  }, [open, defaultType]);

  if (!open) return null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(
        `${API_URL}/directory/profiles/${profileId}/listing-request`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestType,
            requesterName: requesterName.trim(),
            requesterEmail: requesterEmail.trim(),
            organizationRole: organizationRole.trim() || undefined,
            details: details.trim(),
            authorityConfirmed,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Unable to submit request.');
      }
      setSuccessMsg(
        data.message ||
          'Request submitted for PurnaCare Admin & Grievance review.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Manage listing request for ${profileName}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border bg-white p-6 shadow-2xl"
        style={{ borderColor: 'var(--cms-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--cms-primary)' }}
            >
              Transparency, Correction &amp; Takedown Desk
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900">
              {profileName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            ✕
          </button>
        </div>

        {successMsg ? (
          <div className="mt-4 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950">
            <p className="font-bold">✓ Request Submitted</p>
            <p className="leading-relaxed">{successMsg}</p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-4 space-y-3">
            <select
              value={requestType}
              onChange={(e) =>
                setRequestType(e.target.value as ListingRequestType)
              }
              className="w-full rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <option value="CLAIM_PROFILE">
                Claim This Official Hospital / Provider Listing
              </option>
              <option value="REPORT_INACCURATE_INFO">
                Report Incorrect Specialty, Contact, or License Info
              </option>
              <option value="REQUEST_PHOTO_REMOVAL">
                Request Copyright / Photo Removal or Replacement
              </option>
              <option value="REQUEST_DELISTING">
                Request Removal / Delisting of This Profile
              </option>
            </select>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                required
                minLength={2}
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                placeholder="Your Full Name *"
                className="rounded-xl border px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--cms-border)' }}
              />
              <input
                required
                type="email"
                value={requesterEmail}
                onChange={(e) => setRequesterEmail(e.target.value)}
                placeholder="Official Email (e.g. @hospital.org) *"
                className="rounded-xl border px-3 py-2 text-xs outline-none"
                style={{ borderColor: 'var(--cms-border)' }}
              />
            </div>

            <input
              value={organizationRole}
              onChange={(e) => setOrganizationRole(e.target.value)}
              placeholder="Role / Affiliation (e.g. International Desk Head, Photographer, Patient)"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
              style={{ borderColor: 'var(--cms-border)' }}
            />

            <textarea
              required
              minLength={10}
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Specify exact corrections, photo slide number to remove, ownership proof reference, or delisting reason…"
              className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
              style={{ borderColor: 'var(--cms-border)' }}
            />

            <label className="flex items-start gap-2 text-[11px] text-slate-600">
              <input
                type="checkbox"
                checked={authorityConfirmed}
                onChange={(e) => setAuthorityConfirmed(e.target.checked)}
                className="mt-0.5 accent-[var(--cms-primary)]"
              />
              <span>
                I confirm the information submitted is truthful and, for claim
                or takedown requests, that I am authorized to act on behalf of
                the institution or rights holder.
              </span>
            </label>

            {error ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full px-5 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-60"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                {submitting ? 'Submitting…' : 'Submit to Admin & Grievance Desk'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
