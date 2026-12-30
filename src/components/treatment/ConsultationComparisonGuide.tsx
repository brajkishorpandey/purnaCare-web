'use client';

import { useState } from 'react';
import { LocaleDictionary } from '@/lib/i18n';

export function ConsultationComparisonGuide({
  guide,
}: {
  guide: LocaleDictionary['treatmentIndia']['consultationGuide'];
}) {
  const [filter, setFilter] = useState<'all' | 'free' | 'paid'>('all');

  const filtered = guide.options.filter((opt) =>
    filter === 'all' ? true : opt.kind === filter,
  );

  return (
    <section
      className="border-b bg-white py-16 sm:py-20"
      style={{ borderColor: 'var(--cms-border)' }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <p
              className="text-xs font-bold uppercase tracking-[0.18em]"
              style={{ color: 'var(--cms-primary)' }}
            >
              {guide.eyebrow}
            </p>
            <h2 className="cms-heading mt-2 text-3xl font-bold leading-tight sm:text-4xl">
              {guide.heading}
            </h2>
            <p
              className="mt-3 text-base leading-relaxed"
              style={{ color: 'var(--cms-muted)' }}
            >
              {guide.subheading}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={guide.heading}
            className="inline-flex flex-wrap gap-1.5 rounded-2xl border p-1.5"
            style={{
              borderColor: 'var(--cms-border)',
              backgroundColor: 'var(--cms-bg)',
            }}
          >
            {(
              [
                ['all', guide.filterAll],
                ['free', guide.filterFree],
                ['paid', guide.filterPaid],
              ] as const
            ).map(([key, label]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(key)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[var(--cms-primary)] text-white shadow-sm'
                      : 'hover:bg-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="mt-8 overflow-hidden rounded-3xl border shadow-sm"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-start text-sm">
              <thead>
                <tr
                  className="border-b text-xs font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: 'var(--cms-bg)',
                    borderColor: 'var(--cms-border)',
                    color: 'var(--cms-primary-dark)',
                  }}
                >
                  <th className="px-5 py-4 text-start">{guide.colService}</th>
                  <th className="px-5 py-4 text-start">{guide.colTier}</th>
                  <th className="px-5 py-4 text-start">
                    {guide.colTurnaround}
                  </th>
                  <th className="px-5 py-4 text-start">{guide.colIncludes}</th>
                  <th className="px-5 py-4 text-start">{guide.colBestFor}</th>
                </tr>
              </thead>
              <tbody className="divide-y bg-white" style={{ borderColor: 'var(--cms-border)' }}>
                {filtered.map((row, index) => {
                  const isFree = row.kind === 'free';
                  return (
                    <tr
                      key={index}
                      className="align-top transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4 font-bold">
                        <span
                          className={`mb-1.5 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            isFree
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-sky-50 text-sky-900'
                          }`}
                        >
                          {isFree ? guide.freeBadge : guide.paidBadge}
                        </span>
                        <div className="text-sm">{row.service}</div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold">
                        {row.tier}
                      </td>
                      <td
                        className="whitespace-nowrap px-5 py-4 text-xs font-medium"
                        style={{ color: 'var(--cms-muted)' }}
                      >
                        {row.turnaround}
                      </td>
                      <td className="px-5 py-4 text-xs leading-relaxed">
                        {row.includes}
                      </td>
                      <td
                        className="px-5 py-4 text-xs leading-relaxed"
                        style={{ color: 'var(--cms-muted)' }}
                      >
                        {row.bestFor}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
