'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { api } from '@/lib/api';

type PrivacySettings = {
  phoneVisibility: 'HIDDEN' | 'MASKED' | 'VISIBLE';
  showAlternatePhone: boolean;
  showEmailToMembers: boolean;
  acceptEnquiries: boolean;
  maskedPhonePreview: string | null;
};

type DeletionRequest = {
  id: string;
  reason: string;
  details: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  adminNote: string | null;
  createdAt: string;
};

export function ProfilePrivacyAndDeletion({ userId }: { userId?: string }) {
  const [privacy, setPrivacy] = useState<PrivacySettings | null>(null);
  const [deletions, setDeletions] = useState<DeletionRequest[]>([]);
  const [reason, setReason] = useState('PRIVACY_CONCERN');
  const [details, setDetails] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function load() {
    const [pData, dData] = await Promise.all([
      api<PrivacySettings>('/me/privacy'),
      api<{ requests: DeletionRequest[] }>('/me/deletion-requests'),
    ]);
    setPrivacy(pData);
    setDeletions(dData.requests);
  }

  useEffect(() => {
    load().catch(() => {
      // Ignore if unauthenticated; parent redirects.
    });
  }, []);

  async function savePrivacy(event: FormEvent) {
    event.preventDefault();
    if (!privacy) return;
    setErr('');
    setMsg('');
    try {
      const updated = await api<PrivacySettings>('/me/privacy', {
        method: 'PATCH',
        body: JSON.stringify({
          phoneVisibility: privacy.phoneVisibility,
          showAlternatePhone: privacy.showAlternatePhone,
          showEmailToMembers: privacy.showEmailToMembers,
          acceptEnquiries: privacy.acceptEnquiries,
        }),
      });
      setPrivacy(updated);
      setMsg('Contact privacy settings saved.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to save privacy settings');
    }
  }

  async function requestDeletion(event: FormEvent) {
    event.preventDefault();
    if (
      !window.confirm(
        'Send a profile deletion request to administrators? Your account stays active until an admin reviews and approves it.',
      )
    ) {
      return;
    }
    setErr('');
    setMsg('');
    try {
      await api('/me/deletion-requests', {
        method: 'POST',
        body: JSON.stringify({ reason, details: details.trim() || undefined }),
      });
      setDetails('');
      setMsg('Profile deletion request sent to administrators.');
      await load();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to submit deletion request');
    }
  }

  async function cancelDeletion(id: string) {
    setErr('');
    setMsg('');
    try {
      await api(`/me/deletion-requests/${id}`, { method: 'DELETE' });
      setMsg('Deletion request cancelled.');
      await load();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to cancel request');
    }
  }

  const pendingDeletion = deletions.find((d) => d.status === 'PENDING');

  return (
    <div className="mt-10 space-y-6">
      {err ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {err}
        </p>
      ) : null}
      {msg ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {msg}
        </p>
      ) : null}

      {privacy ? (
        <form
          onSubmit={savePrivacy}
          className="space-y-4 rounded-2xl border border-[var(--line)] bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Contact Privacy & Mobile Masking</h2>
              <p className="text-xs text-[var(--muted)]">
                Control whether logged-in members see your phone number or email. Your choice always overrides platform defaults.
              </p>
            </div>
            {userId ? (
              <Link
                href={`/directory/${userId}`}
                className="rounded-full border border-[var(--line)] px-3.5 py-1.5 text-xs font-semibold text-[var(--brand-dark)]"
              >
                View my directory profile ↗
              </Link>
            ) : null}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {(
              [
                ['HIDDEN', 'Hide mobile completely', 'Nobody sees your mobile number'],
                [
                  'MASKED',
                  'Mask mobile number',
                  `Shown as ${privacy.maskedPhonePreview || '••••••0000'}`,
                ],
                [
                  'VISIBLE',
                  'Show to logged-in members',
                  'Full number visible after sign-in',
                ],
              ] as const
            ).map(([val, title, desc]) => (
              <label
                key={val}
                className={`cursor-pointer rounded-xl border p-3 text-sm ${
                  privacy.phoneVisibility === val
                    ? 'border-[var(--brand)] bg-[var(--bg)]'
                    : 'border-[var(--line)]'
                }`}
              >
                <input
                  type="radio"
                  name="phoneVisibility"
                  className="mr-2"
                  checked={privacy.phoneVisibility === val}
                  onChange={() => setPrivacy({ ...privacy, phoneVisibility: val })}
                />
                <span className="font-medium">{title}</span>
                <p className="mt-1 pl-5 text-xs text-[var(--muted)]">{desc}</p>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={privacy.showAlternatePhone}
                onChange={(e) =>
                  setPrivacy({ ...privacy, showAlternatePhone: e.target.checked })
                }
              />
              Allow alternate phone (follows mobile visibility)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={privacy.showEmailToMembers}
                onChange={(e) =>
                  setPrivacy({ ...privacy, showEmailToMembers: e.target.checked })
                }
              />
              Show email to logged-in members
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={privacy.acceptEnquiries}
                onChange={(e) =>
                  setPrivacy({ ...privacy, acceptEnquiries: e.target.checked })
                }
              />
              Accept direct in-platform care enquiries
            </label>
          </div>

          <button
            type="submit"
            className="rounded-full bg-[var(--brand)] px-5 py-2 text-sm font-medium text-white"
          >
            Save privacy preferences
          </button>
        </form>
      ) : null}

      <section className="space-y-4 rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-red-900">Request Profile Deletion</h2>
          <p className="text-xs text-[var(--muted)]">
            If you wish to leave PurnaCare, send a deletion request to platform administrators. Once approved, your personal details and profile are removed from the directory and anonymized.
          </p>
        </div>

        {pendingDeletion ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <div>
              <p className="font-semibold text-amber-900">Deletion request pending admin review</p>
              <p className="text-xs text-amber-800">
                Reason: {pendingDeletion.reason.replaceAll('_', ' ')} · Submitted{' '}
                {new Date(pendingDeletion.createdAt).toLocaleDateString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => cancelDeletion(pendingDeletion.id)}
              className="rounded-full border border-amber-400 bg-white px-4 py-1.5 text-xs font-semibold text-amber-900"
            >
              Cancel request
            </button>
          </div>
        ) : (
          <form onSubmit={requestDeletion} className="space-y-3">
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border bg-white px-3 py-2 text-sm"
            >
              <option value="PRIVACY_CONCERN">Privacy concern</option>
              <option value="NO_LONGER_NEEDED">No longer needed</option>
              <option value="DUPLICATE_ACCOUNT">Duplicate account</option>
              <option value="SWITCHING_PLATFORM">Switching platform</option>
              <option value="OTHER">Other</option>
            </select>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Optional note for administrators"
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-full border border-red-300 px-5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              Send deletion request to admin
            </button>
          </form>
        )}

        {deletions.filter((d) => d.status !== 'PENDING').length ? (
          <div className="space-y-2 border-t pt-3 text-xs text-[var(--muted)]">
            {deletions
              .filter((d) => d.status !== 'PENDING')
              .map((d) => (
                <p key={d.id}>
                  {d.status} ({new Date(d.createdAt).toLocaleDateString()}) —{' '}
                  {d.reason.replaceAll('_', ' ')}
                  {d.adminNote ? ` · Note: ${d.adminNote}` : ''}
                </p>
              ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
