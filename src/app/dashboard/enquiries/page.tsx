'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

type IncomingEnquiry = {
  id: string;
  subject: string;
  message: string;
  status: 'OPEN' | 'REPLIED' | 'CLOSED';
  providerReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  sender: {
    id: string;
    displayName: string;
    role: string | null;
    location: string | null;
    sharedEmail: string | null;
    sharedPhone: string | null;
  };
};

type SentEnquiry = {
  id: string;
  subject: string;
  message: string;
  status: 'OPEN' | 'REPLIED' | 'CLOSED';
  providerReply: string | null;
  repliedAt: string | null;
  createdAt: string;
  shareSenderEmail: boolean;
  shareSenderPhone: boolean;
  recipient: {
    id: string;
    displayName: string;
    profession: string | null;
    location: string | null;
  };
};

export default function DashboardEnquiriesPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'incoming' | 'sent'>('incoming');
  const [incoming, setIncoming] = useState<IncomingEnquiry[]>([]);
  const [sent, setSent] = useState<SentEnquiry[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const res = await api<{
      incoming: IncomingEnquiry[];
      sent: SentEnquiry[];
    }>('/me/enquiries');
    setIncoming(res.incoming);
    setSent(res.sent);
  }, []);

  useEffect(() => {
    load().catch(() => router.push('/auth/login?next=/dashboard/enquiries'));
  }, [load, router]);

  async function sendReply(id: string, reply: string) {
    setError('');
    setMessage('');
    try {
      await api(`/me/enquiries/${id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ reply }),
      });
      setMessage('Reply sent.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reply');
    }
  }

  async function closeEnquiry(id: string) {
    setError('');
    setMessage('');
    try {
      await api(`/me/enquiries/${id}/close`, { method: 'PATCH' });
      setMessage('Enquiry closed.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not close enquiry');
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboard" className="text-sm font-medium" style={{ color: 'var(--cms-primary)' }}>
            ← Back to Dashboard
          </Link>
          <h1 className="cms-heading mt-1 text-3xl font-semibold">Care Enquiries</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--cms-muted)' }}>
            Private, consent-first enquiries between community members. Do not share medical reports, ID numbers, or payment credentials here.
          </p>
        </div>
        <Link
          href="/directory"
          className="rounded-full px-4 py-2 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--cms-primary)' }}
        >
          Find Care Providers
        </Link>
      </div>

      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={() => setTab('incoming')}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            tab === 'incoming' ? 'text-white' : 'border bg-white'
          }`}
          style={{
            backgroundColor: tab === 'incoming' ? 'var(--cms-primary)' : undefined,
            borderColor: 'var(--cms-border)',
          }}
        >
          Incoming ({incoming.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sent')}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${
            tab === 'sent' ? 'text-white' : 'border bg-white'
          }`}
          style={{
            backgroundColor: tab === 'sent' ? 'var(--cms-primary)' : undefined,
            borderColor: 'var(--cms-border)',
          }}
        >
          Sent ({sent.length})
        </button>
      </div>

      {error ? (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {message}
        </p>
      ) : null}

      {tab === 'incoming' ? (
        <div className="mt-6 space-y-4">
          {incoming.map((item) => (
            <IncomingCard
              key={item.id}
              item={item}
              onReply={sendReply}
              onClose={closeEnquiry}
            />
          ))}
          {!incoming.length ? (
            <div className="rounded-2xl border border-dashed bg-white p-10 text-center text-sm" style={{ borderColor: 'var(--cms-border)', color: 'var(--cms-muted)' }}>
              No incoming care enquiries yet. Share your public profile link from your dashboard to let patients find you.
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {sent.map((item) => (
            <article
              key={item.id}
              className="space-y-3 rounded-2xl border bg-white p-5 shadow-sm"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">{item.subject}</h2>
                  <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>
                    To{' '}
                    <Link href={`/directory/${item.recipient.id}`} className="font-semibold underline">
                      {item.recipient.displayName}
                    </Link>{' '}
                    {item.recipient.profession ? `(${item.recipient.profession})` : ''} ·{' '}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span className="rounded-full border px-3 py-0.5 text-xs font-semibold">
                  {item.status}
                </span>
              </div>
              <p className="whitespace-pre-line text-sm">{item.message}</p>
              {item.providerReply ? (
                <div className="rounded-xl p-3.5 text-sm" style={{ backgroundColor: 'var(--cms-tint)' }}>
                  <p className="text-xs font-semibold" style={{ color: 'var(--cms-primary-dark)' }}>
                    Response from {item.recipient.displayName}:
                  </p>
                  <p className="mt-1 whitespace-pre-line">{item.providerReply}</p>
                </div>
              ) : null}
              {item.status !== 'CLOSED' ? (
                <button
                  type="button"
                  onClick={() => closeEnquiry(item.id)}
                  className="rounded-full border px-3.5 py-1 text-xs font-medium"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  Close enquiry
                </button>
              ) : null}
            </article>
          ))}
          {!sent.length ? (
            <div className="rounded-2xl border border-dashed bg-white p-10 text-center text-sm" style={{ borderColor: 'var(--cms-border)', color: 'var(--cms-muted)' }}>
              You haven&apos;t sent any enquiries yet. Browse the Care Directory to reach out to a provider.
            </div>
          ) : null}
        </div>
      )}
    </main>
  );
}

function IncomingCard({
  item,
  onReply,
  onClose,
}: {
  item: IncomingEnquiry;
  onReply: (id: string, reply: string) => Promise<void>;
  onClose: (id: string) => Promise<void>;
}) {
  const [reply, setReply] = useState(item.providerReply || '');

  async function submit(e: FormEvent) {
    e.preventDefault();
    await onReply(item.id, reply);
  }

  return (
    <article
      className="space-y-3 rounded-2xl border bg-white p-5 shadow-sm"
      style={{ borderColor: 'var(--cms-border)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{item.subject}</h2>
          <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>
            From <strong>{item.sender.displayName}</strong>
            {item.sender.location ? ` · ${item.sender.location}` : ''} ·{' '}
            {new Date(item.createdAt).toLocaleDateString()}
          </p>
        </div>
        <span className="rounded-full border px-3 py-0.5 text-xs font-semibold">
          {item.status}
        </span>
      </div>
      <p className="whitespace-pre-line text-sm">{item.message}</p>

      {item.sender.sharedEmail || item.sender.sharedPhone ? (
        <div className="rounded-xl border p-3 text-xs" style={{ borderColor: 'var(--cms-border)', backgroundColor: 'var(--cms-bg)' }}>
          <span className="font-semibold">Consented sender contact: </span>
          {item.sender.sharedEmail ? `Email: ${item.sender.sharedEmail} ` : ''}
          {item.sender.sharedPhone ? `· Phone: ${item.sender.sharedPhone}` : ''}
        </div>
      ) : null}

      {item.status !== 'CLOSED' ? (
        <form onSubmit={submit} className="space-y-2 pt-1">
          <textarea
            required
            minLength={2}
            maxLength={2000}
            rows={2}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Write a helpful response…"
            className="w-full rounded-xl border px-3 py-2 text-sm"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--cms-primary)' }}
            >
              {item.providerReply ? 'Update Reply' : 'Send Reply'}
            </button>
            <button
              type="button"
              onClick={() => onClose(item.id)}
              className="rounded-full border px-4 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              Close
            </button>
          </div>
        </form>
      ) : item.providerReply ? (
        <div className="rounded-xl p-3 text-sm" style={{ backgroundColor: 'var(--cms-bg)' }}>
          <p className="text-xs font-semibold">Your reply:</p>
          <p className="mt-1 whitespace-pre-line">{item.providerReply}</p>
        </div>
      ) : null}
    </article>
  );
}
