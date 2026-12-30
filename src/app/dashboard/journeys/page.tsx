'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { StarDisplay } from '@/components/directory/StarRating';
import { api } from '@/lib/api';

const STAGES = [
  { code: 'PLANNING', label: '1. Planning' },
  { code: 'ENQUIRIES_SENT', label: '2. Enquiries Sent' },
  { code: 'TRAVEL_PLANNED', label: '3. Travel & Stay' },
  { code: 'TREATMENT', label: '4. Care / Treatment' },
  { code: 'RECOVERY', label: '5. Recovery' },
  { code: 'RETURNED', label: '6. Home Follow-Up' },
] as const;

type JourneyStage = (typeof STAGES)[number]['code'];

type JourneyTask = {
  id: string;
  stage: JourneyStage;
  title: string;
  isCompleted: boolean;
};

type CareJourney = {
  id: string;
  title: string;
  careCategory: string;
  originCountry: string | null;
  destinationCountry: string | null;
  destinationCity: string | null;
  targetDate: string | null;
  notes: string | null;
  stage: JourneyStage;
  tasks: JourneyTask[];
};

type SavedItem = {
  id: string;
  provider: {
    id: string;
    displayName: string;
    profession: string | null;
    location: string;
    ratingAvg: number;
    ratingCount: number;
    isFeatured: boolean;
  };
};

export default function DashboardJourneysPage() {
  const router = useRouter();
  const [journeys, setJourneys] = useState<CareJourney[]>([]);
  const [saved, setSaved] = useState<SavedItem[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [jRes, sRes] = await Promise.all([
      api<{ journeys: CareJourney[] }>('/me/journeys'),
      api<{ saved: SavedItem[] }>('/me/saved-providers'),
    ]);
    setJourneys(jRes.journeys);
    setSaved(sRes.saved);
  }, []);

  useEffect(() => {
    load().catch(() => router.push('/auth/login?next=/dashboard/journeys'));
  }, [load, router]);

  async function createJourney(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    setError('');
    try {
      await api('/me/journeys', {
        method: 'POST',
        body: JSON.stringify({
          title: String(form.get('title') || '').trim(),
          careCategory: String(form.get('careCategory') || '').trim(),
          originCountry: String(form.get('originCountry') || '').trim() || undefined,
          destinationCountry:
            String(form.get('destinationCountry') || '').trim() || undefined,
          destinationCity: String(form.get('destinationCity') || '').trim() || undefined,
          targetDate: String(form.get('targetDate') || '').trim() || undefined,
          notes: String(form.get('notes') || '').trim() || undefined,
        }),
      });
      formEl.reset();
      setShowCreate(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create journey');
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/dashboard" className="text-sm font-medium" style={{ color: 'var(--cms-primary)' }}>
            ← Back to Dashboard
          </Link>
          <h1 className="cms-heading mt-1 text-3xl font-semibold">
            Care Journeys & Saved Shortlist
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--cms-muted)' }}>
            Private, patient-controlled planning checklist — not medical clearance or clinical advice.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--cms-primary)' }}
        >
          {showCreate ? 'Cancel' : '+ New Care Journey'}
        </button>
      </div>

      {error ? (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {showCreate ? (
        <form
          onSubmit={createJourney}
          className="mt-6 grid gap-3 rounded-2xl border bg-white p-6 shadow-sm sm:grid-cols-2"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <h2 className="text-lg font-semibold sm:col-span-2">Plan a New Care or Medical Travel Journey</h2>
          <input
            name="title"
            required
            placeholder="Journey title (e.g. Knee Replacement & Rehab)"
            className="rounded-xl border px-3.5 py-2 text-sm"
          />
          <input
            name="careCategory"
            required
            placeholder="Care focus (e.g. Orthopedics, Home Nursing)"
            className="rounded-xl border px-3.5 py-2 text-sm"
          />
          <input
            name="originCountry"
            placeholder="Origin country (optional)"
            className="rounded-xl border px-3.5 py-2 text-sm"
          />
          <input
            name="destinationCountry"
            placeholder="Destination country (optional)"
            className="rounded-xl border px-3.5 py-2 text-sm"
          />
          <input
            name="destinationCity"
            placeholder="Destination city (optional)"
            className="rounded-xl border px-3.5 py-2 text-sm"
          />
          <input
            name="targetDate"
            placeholder="Target month / window (e.g. March 2027)"
            className="rounded-xl border px-3.5 py-2 text-sm"
          />
          <textarea
            name="notes"
            rows={2}
            placeholder="Personal planning notes (avoid storing sensitive ID numbers)"
            className="rounded-xl border px-3.5 py-2 text-sm sm:col-span-2"
          />
          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              className="rounded-full px-6 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--cms-primary)' }}
            >
              Create Journey & Checklist
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <h2 className="text-xl font-semibold">My Care Journeys ({journeys.length})</h2>
          {journeys.map((journey) => {
            const doneCount = journey.tasks.filter((t) => t.isCompleted).length;
            return (
              <article
                key={journey.id}
                className="space-y-4 rounded-2xl border bg-white p-6 shadow-sm"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: 'var(--cms-tint)', color: 'var(--cms-primary-dark)' }}>
                      {journey.careCategory}
                    </span>
                    <h3 className="mt-1.5 text-xl font-semibold">{journey.title}</h3>
                    <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>
                      {[
                        journey.originCountry ? `From ${journey.originCountry}` : null,
                        journey.destinationCity || journey.destinationCountry
                          ? `To ${[journey.destinationCity, journey.destinationCountry].filter(Boolean).join(', ')}`
                          : null,
                        journey.targetDate,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Flexible schedule'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete journey "${journey.title}"?`)) return;
                      await api(`/me/journeys/${journey.id}`, { method: 'DELETE' });
                      await load();
                    }}
                    className="text-xs font-medium text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {STAGES.map((st) => (
                    <button
                      key={st.code}
                      type="button"
                      onClick={async () => {
                        await api(`/me/journeys/${journey.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ stage: st.code }),
                        });
                        await load();
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        journey.stage === st.code ? 'text-white' : 'border'
                      }`}
                      style={{
                        backgroundColor:
                          journey.stage === st.code ? 'var(--cms-primary)' : undefined,
                        borderColor: 'var(--cms-border)',
                      }}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 border-t pt-3" style={{ borderColor: 'var(--cms-border)' }}>
                  <p className="text-xs font-semibold uppercase" style={{ color: 'var(--cms-muted)' }}>
                    Checklist ({doneCount}/{journey.tasks.length} completed)
                  </p>
                  {journey.tasks.map((task) => (
                    <label
                      key={task.id}
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm hover:bg-[var(--cms-bg)]"
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={task.isCompleted}
                          onChange={async (e) => {
                            await api(`/me/journey-tasks/${task.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ isCompleted: e.target.checked }),
                            });
                            await load();
                          }}
                        />
                        <span className={task.isCompleted ? 'line-through opacity-60' : ''}>
                          {task.title}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/me/journey-tasks/${task.id}`, { method: 'DELETE' });
                          await load();
                        }}
                        className="text-xs text-red-700"
                      >
                        ×
                      </button>
                    </label>
                  ))}

                  <div className="flex gap-2 pt-1">
                    <input
                      value={newTaskTitle[journey.id] || ''}
                      onChange={(e) =>
                        setNewTaskTitle((prev) => ({
                          ...prev,
                          [journey.id]: e.target.value,
                        }))
                      }
                      placeholder="Add personal checklist task…"
                      className="flex-1 rounded-xl border px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const title = (newTaskTitle[journey.id] || '').trim();
                        if (!title) return;
                        await api(`/me/journeys/${journey.id}/tasks`, {
                          method: 'POST',
                          body: JSON.stringify({ title }),
                        });
                        setNewTaskTitle((prev) => ({ ...prev, [journey.id]: '' }));
                        await load();
                      }}
                      className="rounded-full border px-3.5 py-1.5 text-xs font-semibold"
                      style={{ borderColor: 'var(--cms-primary)', color: 'var(--cms-primary-dark)' }}
                    >
                      + Add
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {!journeys.length ? (
            <div className="rounded-2xl border border-dashed bg-white p-10 text-center text-sm" style={{ borderColor: 'var(--cms-border)', color: 'var(--cms-muted)' }}>
              No care journeys yet. Click &ldquo;+ New Care Journey&rdquo; above to organize travel, visas, hospital questions, and home recovery tasks.
            </div>
          ) : null}
        </div>

        <aside className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Saved Shortlist ({saved.length})</h2>
            <Link href="/directory" className="text-xs font-semibold underline" style={{ color: 'var(--cms-primary)' }}>
              Browse +
            </Link>
          </div>
          {saved.map((item) => (
            <div
              key={item.id}
              className="space-y-2 rounded-2xl border bg-white p-4 shadow-sm"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <Link
                href={`/directory/${item.provider.id}`}
                className="font-semibold hover:underline"
              >
                {item.provider.displayName}
              </Link>
              {item.provider.profession ? (
                <p className="text-xs font-medium" style={{ color: 'var(--cms-primary)' }}>
                  {item.provider.profession}
                </p>
              ) : null}
              {item.provider.location ? (
                <p className="text-xs" style={{ color: 'var(--cms-muted)' }}>
                  {item.provider.location}
                </p>
              ) : null}
              <StarDisplay
                rating={item.provider.ratingAvg}
                count={item.provider.ratingCount}
                size={14}
              />
              <div className="flex items-center justify-between pt-1 text-xs">
                <Link
                  href={`/directory/${item.provider.id}`}
                  className="font-semibold"
                  style={{ color: 'var(--cms-primary-dark)' }}
                >
                  Open profile →
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await api(`/me/saved-providers/${item.provider.id}`, {
                      method: 'DELETE',
                    });
                    await load();
                  }}
                  className="text-red-700 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {!saved.length ? (
            <div className="rounded-2xl border border-dashed bg-white p-6 text-center text-xs" style={{ borderColor: 'var(--cms-border)', color: 'var(--cms-muted)' }}>
              Save doctors, nurses, hospitals, or hotels from the directory to compare them here.
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
