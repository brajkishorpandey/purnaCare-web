'use client';

import { useState } from 'react';
import { getLocaleMeta } from '@/lib/i18n';
import { useLocale } from '@/components/i18n/LocaleProvider';

export type TranslatedProfileFields = {
  profession: string | null;
  primarySpecialty: string | null;
  bio: string | null;
  languages: string | null;
  categories: Array<{
    code: string;
    label: string;
    fields: Array<{ fieldKey: string; label: string; value: string }>;
  }>;
};

type TranslationApiResponse = {
  profileId: string;
  sourceLanguage: string;
  targetLanguage: string;
  provider: string;
  cached: boolean;
  updatedAt: string;
  translatedText: string;
  translatedFields: TranslatedProfileFields;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export function ProfileTranslationBar({
  profileId,
  originalLanguage = 'en',
  token,
  onTranslatedChange,
}: {
  profileId: string;
  originalLanguage?: string | null;
  token?: string | null;
  onTranslatedChange?: (
    showingTranslated: boolean,
    fields: TranslatedProfileFields | null,
    summaryText: string | null,
  ) => void;
}) {
  const { locale, t } = useLocale();
  const normalizedOriginal = (originalLanguage || 'en').toLowerCase();
  const normalizedSource =
    normalizedOriginal === 'cn' || normalizedOriginal.startsWith('zh')
      ? 'cn'
      : normalizedOriginal.split('-')[0] || 'en';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TranslationApiResponse | null>(null);
  const [showingTranslated, setShowingTranslated] = useState(false);

  // Only render when viewer's active site locale differs from the profile's original language
  if (locale === normalizedSource) {
    return null;
  }

  const activeMeta = getLocaleMeta(locale);
  const sourceMeta = getLocaleMeta(
    (['en', 'cn', 'fr', 'de', 'es', 'nl', 'ar', 'hi', 'sv'].includes(
      normalizedSource,
    )
      ? normalizedSource
      : 'en') as typeof locale,
  );

  async function handleTranslateClick() {
    // If already fetched for this exact target locale in memory, toggle instantly
    if (result && result.targetLanguage === locale) {
      const nextState = !showingTranslated;
      setShowingTranslated(nextState);
      onTranslatedChange?.(
        nextState,
        nextState ? result.translatedFields : null,
        nextState ? result.translatedText : null,
      );
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `${API_URL}/directory/profiles/${encodeURIComponent(profileId)}/translate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ targetLanguage: locale }),
        },
      );
      const json = (await res.json().catch(() => ({}))) as Partial<
        TranslationApiResponse & { message?: string }
      >;
      if (!res.ok || !json.translatedText || !json.translatedFields) {
        throw new Error(json.message || 'Unable to translate profile');
      }
      const full = json as TranslationApiResponse;
      setResult(full);
      setShowingTranslated(true);
      onTranslatedChange?.(true, full.translatedFields, full.translatedText);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to translate profile',
      );
    } finally {
      setLoading(false);
    }
  }

  const translateLabel = t.directory.translateTo.replace(
    '{language}',
    `${activeMeta.nativeName}`,
  );
  const showOriginalLabel = t.directory.showOriginal.replace(
    '{language}',
    sourceMeta.nativeName,
  );
  const originalNote = t.directory.originalLanguageNote.replace(
    '{language}',
    sourceMeta.nativeName,
  );
  const translatedBadge = t.directory.translatedBadge.replace(
    '{language}',
    activeMeta.nativeName,
  );

  return (
    <div
      className="mb-5 rounded-2xl border p-4 shadow-2xs"
      style={{
        borderColor: 'var(--cms-border)',
        backgroundColor: showingTranslated ? '#EFF6FF' : 'var(--cms-bg)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-base" aria-hidden="true">
            🌐
          </span>
          {showingTranslated && result ? (
            <>
              <span
                className="font-semibold"
                style={{ color: 'var(--cms-primary-dark)' }}
              >
                {translatedBadge}
              </span>
              {result.cached ? (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  ⚡ {t.directory.cachedBadge}
                </span>
              ) : null}
            </>
          ) : (
            <span className="font-medium" style={{ color: 'var(--cms-muted)' }}>
              {originalNote}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleTranslateClick()}
          className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold shadow-2xs transition disabled:opacity-60"
          style={
            showingTranslated
              ? {
                  backgroundColor: '#FFFFFF',
                  color: 'var(--cms-primary-dark)',
                  border: '1px solid var(--cms-border)',
                }
              : {
                  backgroundColor: 'var(--cms-primary)',
                  color: '#FFFFFF',
                }
          }
        >
          {loading
            ? t.directory.translating
            : showingTranslated
              ? showOriginalLabel
              : translateLabel}
        </button>
      </div>

      {showingTranslated && result ? (
        <p
          className="mt-3 rounded-xl border bg-white p-3.5 text-sm leading-relaxed"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          {result.translatedText}
        </p>
      ) : null}

      {error ? (
        <p className="mt-2 text-xs font-medium text-red-700">{error}</p>
      ) : null}
    </div>
  );
}
