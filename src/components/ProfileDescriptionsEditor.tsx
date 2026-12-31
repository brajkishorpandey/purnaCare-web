'use client';

import { FormEvent, useEffect, useState } from 'react';
import { RichTextEditor } from '@/components/RichTextEditor';
import { api } from '@/lib/api';

const HOSPITAL_TYPE_SUGGESTIONS = [
  'Allopathic Multi-Specialty',
  'Ayurveda & Integrative Medicine',
  'Ayurveda & Eye Specialty',
  'Ayurveda & Yoga / Naturopathy',
  'Yoga & Naturopathy',
  'Homoeopathy',
  'Oncology Specialty',
  'Ophthalmology / Eye',
  'Cardiac Specialty',
  'Govt. Tertiary / Research Institute',
  'Mother & Child',
];

export function ProfileDescriptionsEditor({
  activeRole,
}: {
  activeRole: string;
}) {
  const [shortDescription, setShortDescription] = useState('');
  const [longDescriptionHtml, setLongDescriptionHtml] = useState('');
  const [hospitalType, setHospitalType] = useState('');
  const [website, setWebsite] = useState('');
  const [treatmentsText, setTreatmentsText] = useState('');
  const [profileSlug, setProfileSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api<{
      slug?: string;
      hospitalType: string;
      website?: string;
      treatments: string[];
      shortDescription: string;
      longDescriptionHtml: string;
    }>('/me/descriptions')
      .then((res) => {
        setProfileSlug(res.slug || '');
        setHospitalType(res.hospitalType || '');
        setWebsite(res.website || '');
        setTreatmentsText((res.treatments || []).join(', '));
        setShortDescription(res.shortDescription || '');
        setLongDescriptionHtml(res.longDescriptionHtml || '');
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const treatments = treatmentsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 30);
      await api('/me/descriptions', {
        method: 'PATCH',
        body: JSON.stringify({
          shortDescription,
          longDescriptionHtml,
          website: website.trim(),
          ...(activeRole === 'HOSPITAL' ? { hospitalType } : {}),
          treatments,
        }),
      });
      setMsg(
        'Saved! Your website link, short summary, rich HTML article, and treatments are now live on your public directory profile.',
      );
    } catch (error) {
      setErr(
        error instanceof Error
          ? error.message
          : 'Unable to save profile descriptions',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) return null;

  return (
    <form
      onSubmit={save}
      className="mt-8 space-y-4 rounded-3xl border bg-white p-6 shadow-sm"
      style={{ borderColor: 'var(--cms-border)' }}
    >
      <div>
        <h3 className="text-base font-bold text-slate-900">
          Short Description &amp; Rich HTML Detailed Article
        </h3>
        <p className="mt-1 text-xs" style={{ color: 'var(--cms-muted)' }}>
          Shown publicly on your directory card and full detail page (no sign-in
          required to read). Use headings, lists, and bold highlights for clarity.
        </p>
      </div>

      {activeRole === 'HOSPITAL' ? (
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
            Hospital Type
          </label>
          <select
            value={hospitalType}
            onChange={(e) => setHospitalType(e.target.value)}
            className="mt-1 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <option value="">Select hospital type…</option>
            {HOSPITAL_TYPE_SUGGESTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
            {activeRole === 'HOSPITAL'
              ? 'Official Hospital Website'
              : 'Official Website / Practice Link'}
          </label>
          {website.trim() ? (
            <a
              href={
                /^https?:\/\//i.test(website.trim())
                  ? website.trim()
                  : `https://${website.trim()}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold underline"
              style={{ color: 'var(--cms-primary)' }}
            >
              Open website ↗
            </a>
          ) : null}
        </div>
        <input
          type="text"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="https://www.yourhospital.com"
          className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
          style={{ borderColor: 'var(--cms-border)' }}
        />
        <p className="mt-1 text-[11px]" style={{ color: 'var(--cms-muted)' }}>
          Shown publicly on search cards and your hospital profile page.
          {profileSlug ? (
            <>
              {' '}
              Your SEO page link:{' '}
              <span className="font-semibold text-slate-700">
                /directory/{profileSlug}
              </span>
            </>
          ) : null}
        </p>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
          Short Description (2–3 sentences shown on search cards)
        </label>
        <textarea
          rows={3}
          maxLength={600}
          value={shortDescription}
          onChange={(e) => setShortDescription(e.target.value)}
          placeholder="Concise summary of your hospital, specialty, experience, or care approach…"
          className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
          style={{ borderColor: 'var(--cms-border)' }}
        />
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
          Key Treatments / Procedures / Skills (comma-separated)
        </label>
        <input
          value={treatmentsText}
          onChange={(e) => setTreatmentsText(e.target.value)}
          placeholder="e.g., Panchakarma Detox, Robotic Knee Replacement, Post-Op ICU Nursing…"
          className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
          style={{ borderColor: 'var(--cms-border)' }}
        />
      </div>

      <RichTextEditor
        label="Long Description / Full Article (HTML Rich Editor)"
        helperText="Use Visual toolbar or switch to HTML Source. Unsafe scripts are stripped automatically on save."
        value={longDescriptionHtml}
        onChange={setLongDescriptionHtml}
      />

      {err ? <p className="text-xs font-semibold text-red-700">{err}</p> : null}
      {msg ? (
        <p className="text-xs font-semibold text-emerald-800">{msg}</p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-full px-6 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-60"
          style={{ backgroundColor: 'var(--cms-primary)' }}
        >
          {saving ? 'Saving…' : 'Save Descriptions & Article'}
        </button>
      </div>
    </form>
  );
}
