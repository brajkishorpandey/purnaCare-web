'use client';

import Link from 'next/link';
import { ChangeEvent, useEffect, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { api, getToken } from '@/lib/api';
import { resolveProfileImageSrc } from '@/lib/profileImage';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export function ProfileGalleryManager({
  activeRole,
}: {
  activeRole: string;
}) {
  const { href } = useLocale();
  const [profileId, setProfileId] = useState('');
  const [gallery, setGallery] = useState<string[]>([]);
  const [coverImage, setCoverImage] = useState<string>('');
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api<{
      profileId: string;
      galleryImages: string[];
      avatarKey: string | null;
    }>('/me/gallery')
      .then((res) => {
        setProfileId(res.profileId || '');
        const imgs = Array.isArray(res.galleryImages) ? res.galleryImages : [];
        setGallery(imgs);
        setCoverImage(
          (res.avatarKey &&
          (res.avatarKey.startsWith('/') || res.avatarKey.startsWith('http'))
            ? res.avatarKey
            : imgs[0]) || '',
        );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function persist(nextGallery: string[], nextCover?: string) {
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      const cov =
        nextCover !== undefined
          ? nextCover
          : nextGallery.includes(coverImage)
            ? coverImage
            : nextGallery[0] || '';
      const res = await api<{
        galleryImages: string[];
        avatarKey: string | null;
      }>('/me/gallery', {
        method: 'PATCH',
        body: JSON.stringify({
          galleryImages: nextGallery,
          coverImage: cov || null,
        }),
      });
      setGallery(res.galleryImages || []);
      setCoverImage(res.avatarKey || res.galleryImages?.[0] || '');
      setMsg('Gallery saved! Slideshow updated on your public profile.');
    } catch (error) {
      setErr(
        error instanceof Error ? error.message : 'Could not update gallery',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleMultiUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploading(true);
    setErr('');
    setMsg('');
    try {
      const fd = new FormData();
      for (const f of files.slice(0, 10)) {
        fd.append('files', f);
      }
      const token = getToken();
      const resp = await fetch(`${API_URL}/me/gallery/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const json = (await resp.json()) as {
        message?: string;
        added?: string[];
        galleryImages?: string[];
        avatarKey?: string | null;
      };
      if (!resp.ok) {
        throw new Error(json.message || 'Upload failed');
      }
      setGallery(json.galleryImages || []);
      setCoverImage(json.avatarKey || json.galleryImages?.[0] || '');
      setMsg(
        `Uploaded ${json.added?.length ?? files.length} photo(s) to your slideshow gallery.`,
      );
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Photo upload failed');
    } finally {
      setUploading(false);
    }
  }

  function addUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('/images/') &&
      !trimmed.startsWith('/api/v1/directory/gallery/')
    ) {
      setErr('Enter a valid https:// or http:// image URL.');
      return;
    }
    if (gallery.includes(trimmed)) {
      setErr('This photo is already in your gallery.');
      return;
    }
    if (gallery.length >= 20) {
      setErr('Maximum 20 photos allowed in the gallery.');
      return;
    }
    const next = [...gallery, trimmed];
    setGallery(next);
    setUrlInput('');
    void persist(next, coverImage || trimmed);
  }

  function moveSlide(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= gallery.length) return;
    const next = [...gallery];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setGallery(next);
    void persist(next, next[0]);
  }

  function setAsCover(url: string) {
    const next = [url, ...gallery.filter((x) => x !== url)];
    setGallery(next);
    setCoverImage(url);
    void persist(next, url);
  }

  function removeSlide(url: string) {
    const next = gallery.filter((x) => x !== url);
    setGallery(next);
    const nextCover = coverImage === url ? next[0] || '' : coverImage;
    setCoverImage(nextCover);
    void persist(next, nextCover);
  }

  if (loading) return null;

  return (
    <div
      className="mt-8 rounded-2xl border bg-slate-50/60 p-5 sm:p-6"
      style={{ borderColor: 'var(--cms-border)' }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            {activeRole === 'HOSPITAL'
              ? 'Hospital Photos & Slideshow Gallery'
              : 'Profile Photos & Slideshow Gallery'}
          </h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--cms-muted)' }}>
            Upload multiple building, department, room, and facility photos
            (JPG, PNG, or WEBP, up to 5 MB each, max 20 photos). Slide 1 is used
            as your cover photo in search results.
          </p>
        </div>
        {profileId ? (
          <Link
            href={href(`/directory/${profileId}`)}
            className="rounded-full border bg-white px-3.5 py-1.5 text-xs font-semibold hover:border-[var(--cms-primary)]"
            style={{
              borderColor: 'var(--cms-border)',
              color: 'var(--cms-primary)',
            }}
          >
            Preview Public Slideshow ↗
          </Link>
        ) : null}
      </div>

      {/* Upload + URL Controls */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label
          className="cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
          style={{ backgroundColor: 'var(--cms-primary)' }}
        >
          {uploading ? 'Uploading…' : '+ Upload Multiple Photos'}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={uploading || saving || gallery.length >= 20}
            onChange={(e) => void handleMultiUpload(e)}
          />
        </label>

        <div className="flex min-w-[240px] flex-1 gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste an image URL (https://…)"
            className="w-full rounded-xl border bg-white px-3 py-2 text-xs outline-none focus:border-[var(--cms-primary)]"
            style={{ borderColor: 'var(--cms-border)' }}
          />
          <button
            type="button"
            disabled={saving || !urlInput.trim()}
            onClick={addUrl}
            className="shrink-0 rounded-xl border bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[var(--cms-primary)] disabled:opacity-50"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            Add URL
          </button>
        </div>
      </div>

      {err ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {err}
        </p>
      ) : null}
      {msg ? (
        <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {msg}
        </p>
      ) : null}

      {/* Slide Cards Grid */}
      {gallery.length === 0 ? (
        <div
          className="mt-4 rounded-xl border border-dashed bg-white px-4 py-8 text-center text-xs"
          style={{
            borderColor: 'var(--cms-border)',
            color: 'var(--cms-muted)',
          }}
        >
          No gallery photos added yet. Upload multiple photos above to build
          your interactive slideshow carousel.
        </div>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((rawUrl, idx) => {
            const previewUrl = resolveProfileImageSrc(rawUrl) || rawUrl;
            const isCover = idx === 0;
            return (
              <div
                key={rawUrl}
                className={`overflow-hidden rounded-xl border bg-white shadow-xs ${
                  isCover ? 'ring-2 ring-[var(--cms-primary)]/40' : ''
                }`}
                style={{
                  borderColor: isCover
                    ? 'var(--cms-primary)'
                    : 'var(--cms-border)',
                }}
              >
                <div className="relative h-36 w-full bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={`Slide ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                      isCover ? 'bg-emerald-600' : 'bg-slate-900/70'
                    }`}
                  >
                    {isCover ? '★ Cover · Slide 1' : `Slide ${idx + 1}`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1.5 p-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={saving || idx === 0}
                      onClick={() => moveSlide(idx, -1)}
                      title="Move left"
                      className="rounded-lg border px-2 py-1 text-[11px] font-bold hover:bg-slate-50 disabled:opacity-35"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={saving || idx === gallery.length - 1}
                      onClick={() => moveSlide(idx, 1)}
                      title="Move right"
                      className="rounded-lg border px-2 py-1 text-[11px] font-bold hover:bg-slate-50 disabled:opacity-35"
                    >
                      →
                    </button>
                    {!isCover ? (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setAsCover(rawUrl)}
                        className="rounded-lg border px-2 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-40"
                      >
                        Set Cover
                      </button>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => removeSlide(rawUrl)}
                    className="rounded-lg border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
