'use client';

import Link from 'next/link';
import { useState } from 'react';
import { safeHref } from '@/lib/cms';
import { SiteLocale, localePath } from '@/lib/i18n';

type AnyObj = Record<string, unknown>;

type TableRowItem = {
  cells?: unknown[];
  badgeTone?: string;
  href?: string;
  linkLabel?: string;
  details?: unknown[];
};

type HighlightItem = {
  label?: string;
  value?: string;
  subtext?: string;
};

function str(val: unknown): string {
  return typeof val === 'string' ? val : val == null ? '' : String(val);
}

function resolveLinkHref(rawHref: string, locale: SiteLocale) {
  const safe = safeHref(rawHref);
  if (safe.startsWith('http://') || safe.startsWith('https://')) {
    return { href: safe, external: true };
  }
  const normalized =
    safe === '/medical-tourism' ? '/treatment-in-india' : safe;
  return { href: localePath(locale, normalized), external: false };
}

function cellPillClass(cellText: string): string | null {
  const t = cellText.trim().toLowerCase();
  if (
    t === 'yes' ||
    t.startsWith('yes ') ||
    t.startsWith('yes,') ||
    t === 'free' ||
    t.startsWith('free ') ||
    t.includes('cheaper') ||
    t.includes('más barato') ||
    t.includes('moins cher') ||
    t.includes('günstiger') ||
    t.includes('goedkoper') ||
    t.includes('billigare') ||
    t.includes('便宜') ||
    t.includes('सस्ता') ||
    t.includes('أرخص') ||
    t === '是' ||
    t.startsWith('是（') ||
    t === '免费' ||
    t.startsWith('免费') ||
    t === 'हाँ' ||
    t.startsWith('हाँ ') ||
    t.startsWith('निःशुल्क') ||
    t === 'نعم' ||
    t.startsWith('نعم ') ||
    t === 'sí' ||
    t.startsWith('sí ') ||
    t === 'oui' ||
    t.startsWith('oui ') ||
    t === 'ja' ||
    t.startsWith('ja ')
  ) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (
    t.includes('conditional') ||
    t.includes('initial') ||
    t.includes('requires official') ||
    t.includes('有条件') ||
    t.includes('初步') ||
    t.includes('官方核实') ||
    t.includes('शर्त') ||
    t.includes('प्रारंभिक') ||
    t.includes('आधिकारिक')
  ) {
    return 'bg-amber-50 text-amber-900 border-amber-200';
  }
  if (
    t.includes('confirm') ||
    t.includes('待确认') ||
    t.includes('待院方') ||
    t.includes('पुष्टि') ||
    t.includes('قيد التأكيد') ||
    t.includes('غير مؤكد')
  ) {
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }
  return null;
}

export function CmsDataTableClient({
  content,
  style,
  locale,
}: {
  content: AnyObj;
  style: React.CSSProperties;
  locale: SiteLocale;
}) {
  const eyebrow = str(content.eyebrow);
  const heading = str(content.heading);
  const subheading = str(content.subheading);
  const note = str(content.note);
  const defaultLinkHeader: Record<SiteLocale, string> = {
    en: 'Link',
    cn: '官方链接',
    hi: 'आधिकारिक लिंक',
    ar: 'الرابط الرسمي',
    es: 'Enlace',
    fr: 'Lien',
    de: 'Link',
    nl: 'Link',
    sv: 'Länk',
  };
  const linkColumnLabel =
    str(content.linkColumnLabel) || defaultLinkHeader[locale] || 'Link';

  const columns = Array.isArray(content.columns)
    ? content.columns.map((c) => str(c))
    : [];
  const rows: TableRowItem[] = Array.isArray(content.rows)
    ? (content.rows as TableRowItem[])
    : [];
  const highlights: HighlightItem[] = Array.isArray(content.highlights)
    ? (content.highlights as HighlightItem[])
    : [];
  const checklist: string[] = Array.isArray(content.checklist)
    ? content.checklist.map((q) => str(q)).filter(Boolean)
    : [];

  const [checkedSet, setCheckedSet] = useState<Record<number, boolean>>({});
  const [copied, setCopied] = useState(false);

  const checkedCount = Object.values(checkedSet).filter(Boolean).length;
  const copyLabel = str(content.checklistCopyLabel) || 'Copy questionnaire';
  const copiedLabel = str(content.checklistCopiedLabel) || 'Copied ✓';

  function toggleQuestion(idx: number) {
    setCheckedSet((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  async function copyChecklist() {
    const text = checklist.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  }

  const rawCta =
    content.cta && typeof content.cta === 'object'
      ? (content.cta as AnyObj)
      : null;
  const ctaLink =
    rawCta && str(rawCta.label) && str(rawCta.href)
      ? {
          label: str(rawCta.label),
          ...resolveLinkHref(str(rawCta.href), locale),
        }
      : null;

  return (
    <section
      className="border-b py-14 sm:py-18"
      style={{ ...style, borderColor: 'var(--cms-border)' }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {eyebrow || heading || subheading ? (
          <div className="max-w-3xl">
            {eyebrow ? (
              <p
                className="text-xs font-bold uppercase tracking-[0.18em]"
                style={{ color: 'var(--cms-primary)' }}
              >
                {eyebrow}
              </p>
            ) : null}
            {heading ? (
              <h2 className="cms-heading mt-2 text-2xl font-bold leading-tight sm:text-4xl">
                {heading}
              </h2>
            ) : null}
            {subheading ? (
              <p
                className="mt-3 text-sm leading-relaxed sm:text-base"
                style={{ color: 'var(--cms-muted)' }}
              >
                {subheading}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Optional KPI / Cost Comparison Highlight Cards */}
        {highlights.length > 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {highlights.map((h, idx) => (
              <div
                key={idx}
                className="rounded-2xl border bg-white p-5 shadow-xs"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                <p
                  className="text-2xl font-bold sm:text-3xl"
                  style={{
                    color:
                      idx === highlights.length - 1
                        ? 'var(--cms-accent)'
                        : 'var(--cms-primary-dark)',
                  }}
                >
                  {str(h.value)}
                </p>
                <p
                  className="mt-1.5 text-xs font-semibold leading-snug sm:text-sm"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {str(h.label)}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        {/* Responsive Data Table */}
        {columns.length > 0 && rows.length > 0 ? (
          <div
            className="mt-8 overflow-hidden rounded-3xl border bg-white shadow-sm"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y text-start text-sm">
                <thead
                  style={{
                    backgroundColor: 'var(--cms-tint)',
                    borderColor: 'var(--cms-border)',
                  }}
                >
                  <tr>
                    {columns.map((col, idx) => (
                      <th
                        key={idx}
                        scope="col"
                        className="px-5 py-3.5 text-start text-xs font-bold uppercase tracking-wider"
                        style={{ color: 'var(--cms-primary-dark)' }}
                      >
                        {col}
                      </th>
                    ))}
                    {rows.some((r) => r.href) ? (
                      <th
                        scope="col"
                        className="px-5 py-3.5 text-end text-xs font-bold uppercase tracking-wider"
                        style={{ color: 'var(--cms-primary-dark)' }}
                      >
                        {linkColumnLabel}
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody
                  className="divide-y"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  {rows.map((row, rIdx) => {
                    const cells = Array.isArray(row.cells)
                      ? row.cells.map((c) => str(c))
                      : [];
                    const details = Array.isArray(row.details)
                      ? row.details.map((d) => str(d)).filter(Boolean)
                      : [];
                    const resolved = row.href
                      ? resolveLinkHref(row.href, locale)
                      : null;

                    return (
                      <tr key={rIdx} className="align-top transition hover:bg-slate-50/70">
                        {cells.map((cell, cIdx) => {
                          const pill = cIdx >= 2 ? cellPillClass(cell) : null;
                          return (
                            <td key={cIdx} className="px-5 py-4">
                              {cIdx === 0 ? (
                                <div>
                                  <span
                                    className="font-bold"
                                    style={{ color: 'var(--cms-ink)' }}
                                  >
                                    {cell}
                                  </span>
                                  {details.length > 0 ? (
                                    <ul
                                      className="mt-2 space-y-1 text-xs leading-relaxed"
                                      style={{ color: 'var(--cms-muted)' }}
                                    >
                                      {details.map((d, dIdx) => (
                                        <li key={dIdx}>• {d}</li>
                                      ))}
                                    </ul>
                                  ) : null}
                                </div>
                              ) : pill ? (
                                <span
                                  className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${pill}`}
                                >
                                  {cell}
                                </span>
                              ) : (
                                <span style={{ color: 'var(--cms-ink)' }}>
                                  {cell}
                                </span>
                              )}
                            </td>
                          );
                        })}
                        {rows.some((r) => r.href) ? (
                          <td className="whitespace-nowrap px-5 py-4 text-end">
                            {resolved ? (
                              resolved.external ? (
                                <a
                                  href={resolved.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-[var(--cms-tint)]"
                                  style={{
                                    borderColor: 'var(--cms-border)',
                                    color: 'var(--cms-primary)',
                                  }}
                                >
                                  {row.linkLabel || 'Official Site ↗'}
                                </a>
                              ) : (
                                <Link
                                  href={resolved.href}
                                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-[var(--cms-tint)]"
                                  style={{
                                    borderColor: 'var(--cms-border)',
                                    color: 'var(--cms-primary)',
                                  }}
                                >
                                  {row.linkLabel || 'View Profile →'}
                                </Link>
                              )
                            ) : null}
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* Optional Interactive 18-Point Survey Checklist */}
        {checklist.length > 0 ? (
          <div
            className="mt-8 rounded-3xl border bg-white p-6 shadow-sm sm:p-8"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--cms-border)' }}>
              <span
                className="rounded-full px-3.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--cms-tint)',
                  color: 'var(--cms-primary-dark)',
                }}
              >
                {checkedCount} / {checklist.length}
              </span>
              <button
                type="button"
                onClick={() => void copyChecklist()}
                className="rounded-full px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                {copied ? copiedLabel : copyLabel}
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {checklist.map((question, idx) => {
                const checked = Boolean(checkedSet[idx]);
                return (
                  <label
                    key={idx}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-sm transition ${
                      checked
                        ? 'border-[var(--cms-primary)] bg-[var(--cms-tint)]'
                        : 'hover:bg-slate-50'
                    }`}
                    style={
                      checked ? undefined : { borderColor: 'var(--cms-border)' }
                    }
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleQuestion(idx)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--cms-primary)]"
                    />
                    <span className="leading-snug">{question}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ) : null}

        {note ? (
          <p
            className="mt-5 rounded-2xl border bg-white/80 px-4 py-3 text-xs leading-relaxed"
            style={{
              borderColor: 'var(--cms-border)',
              color: 'var(--cms-muted)',
            }}
          >
            {note}
          </p>
        ) : null}

        {ctaLink ? (
          <div className="mt-6">
            {ctaLink.external ? (
              <a
                href={ctaLink.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-sm"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                {ctaLink.label}
              </a>
            ) : (
              <Link
                href={ctaLink.href}
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-sm"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                {ctaLink.label}
              </Link>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
