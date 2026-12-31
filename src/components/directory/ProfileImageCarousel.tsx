'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { resolveProfileImageSrc } from '@/lib/profileImage';

export interface GallerySlide {
  src: string;
  caption?: string;
}

function inferSlideCaption(src: string, idx: number): string {
  const lower = src.toLowerCase();
  if (lower.includes('/images/hospitals/real/')) {
    return idx === 0
      ? 'Hospital Building & Campus Photo'
      : `Hospital Photo ${idx + 1}`;
  }
  if (lower.includes('/directory/gallery/')) {
    return idx === 0 ? 'Hospital Cover Photo' : `Hospital Photo ${idx + 1}`;
  }
  if (lower.includes('facility-lobby-lounge')) {
    return 'International Patient Atrium & Welcome Lounge';
  }
  if (lower.includes('facility-robotic-ot')) {
    return 'Modular Robotic Surgery & Operation Theatre';
  }
  if (lower.includes('facility-mri-imaging')) {
    return '3T MRI Diagnostic & Imaging Suite';
  }
  if (lower.includes('facility-recovery-suite')) {
    return 'Private Inpatient Recovery Suite';
  }
  if (lower.includes('facility-ayurveda-therapy')) {
    return 'Traditional Ayurveda Panchakarma Therapy Suite';
  }
  if (lower.includes('recovery-wellness')) {
    return 'Rehabilitation & Holistic Recovery Space';
  }
  if (lower.includes('home-care-support')) {
    return 'Nursing & Post-Discharge Support';
  }
  if (lower.includes('campus-regional-institute-2')) {
    return 'Tertiary Care & Teaching Wing';
  }
  if (idx === 0) {
    return 'Hospital Campus Exterior';
  }
  return 'Hospital Facility & Campus View';
}

export function ProfileImageCarousel({
  images,
  title,
  subtitle,
  isFeatured,
  isHospital,
  ratingAvg,
  ratingCount,
}: {
  images: string[];
  title: string;
  subtitle?: string | null;
  isFeatured?: boolean;
  isHospital?: boolean;
  ratingAvg?: number;
  ratingCount?: number;
}) {
  const slides: GallerySlide[] = images
    .map((src) => resolveProfileImageSrc(src) || src.trim())
    .filter(Boolean)
    .filter((src, i, arr) => arr.indexOf(src) === i)
    .map((src, idx) => ({
      src,
      caption: inferSlideCaption(src, idx),
    }));

  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = slides.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;

  const goPrev = useCallback(() => {
    if (count < 2) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count < 2) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  useEffect(() => {
    if (count < 2 || !autoPlay || hovered || lightboxOpen) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [count, autoPlay, hovered, lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, goPrev, goNext]);

  if (count === 0) return null;

  const activeSlide = slides[safeIndex];

  return (
    <div>
      {/* Main Sliding Hero Viewport */}
      <div
        className="group relative h-64 w-full overflow-hidden bg-slate-900 select-none sm:h-80 md:h-[360px]"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) > 40) {
            if (delta < 0) goNext();
            else goPrev();
          }
        }}
        role="region"
        aria-roledescription="carousel"
        aria-label={`${title} photo gallery`}
      >
        {/* Sliding horizontal track */}
        <div
          className="flex h-full w-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div key={slide.src} className="relative h-full w-full shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.src}
                alt={`${title} — ${slide.caption || `Photo ${idx + 1}`}`}
                className="h-full w-full cursor-zoom-in object-cover"
                onClick={() => setLightboxOpen(true)}
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
            </div>
          ))}
        </div>

        {/* Contrast gradient */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-slate-950/25" />

        {/* Top bar controls: photo counter + caption + play/pause + expand */}
        <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {count > 1 ? (
              <span className="rounded-full bg-slate-950/65 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                📷 {safeIndex + 1} / {count}
              </span>
            ) : null}
            {activeSlide?.caption ? (
              <span className="hidden rounded-full bg-slate-950/55 px-3 py-1 text-[11px] font-medium text-white/95 backdrop-blur-sm sm:inline-block">
                {activeSlide.caption}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            {count > 1 ? (
              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                aria-label={autoPlay ? 'Pause slideshow' : 'Play slideshow'}
                title={autoPlay ? 'Pause auto-slide' : 'Resume auto-slide'}
                className="rounded-full bg-slate-950/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-slate-950/85"
              >
                {autoPlay ? '⏸ Pause' : '▶ Auto'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="View full screen photo"
              title="Open full-screen view"
              className="rounded-full bg-slate-950/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-slate-950/85"
            >
              ⤢ Full View
            </button>
          </div>
        </div>

        {/* Left / Right Slide Arrows */}
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-lg font-bold text-slate-900 shadow-md backdrop-blur-sm transition hover:scale-105 hover:bg-white sm:left-4"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-lg font-bold text-slate-900 shadow-md backdrop-blur-sm transition hover:scale-105 hover:bg-white sm:right-4"
            >
              ›
            </button>
          </>
        ) : null}

        {/* Bottom Overlay: Hospital Heading + Rating + Dot Indicators */}
        <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-4 text-white sm:bottom-5 sm:left-6 sm:right-6">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap gap-1.5">
              {isFeatured ? (
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-950">
                  ★ Featured {isHospital ? 'Hospital' : 'Profile'}
                </span>
              ) : null}
              {isHospital ? (
                <span className="rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  Open Public Hospital Listing · No Login Required
                </span>
              ) : null}
            </div>
            <h1 className="cms-heading mt-2 text-2xl font-bold text-white drop-shadow-sm sm:text-4xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 text-sm text-white/90">📍 {subtitle}</p>
            ) : null}
          </div>

          <div className="pointer-events-auto flex items-end gap-3">
            {count > 1 ? (
              <div
                className="flex items-center gap-1.5 rounded-full bg-slate-950/50 px-2.5 py-1.5 backdrop-blur-sm"
                role="tablist"
                aria-label="Choose slide"
              >
                {slides.map((slide, idx) => (
                  <button
                    key={slide.src}
                    type="button"
                    role="tab"
                    aria-selected={idx === safeIndex}
                    aria-label={`Show photo ${idx + 1}: ${slide.caption || ''}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === safeIndex
                        ? 'w-6 bg-white'
                        : 'w-2 bg-white/55 hover:bg-white/85'
                    }`}
                  />
                ))}
              </div>
            ) : null}

            {ratingAvg !== undefined ? (
              <div className="rounded-2xl bg-white/95 px-4 py-2 text-right text-slate-900 shadow-md">
                <div className="text-lg font-extrabold text-amber-600">
                  {ratingCount ? `${ratingAvg.toFixed(1)} ★` : 'New'}
                </div>
                <div className="text-[11px] font-medium text-slate-600">
                  {ratingCount
                    ? `${ratingCount} rating${ratingCount === 1 ? '' : 's'}`
                    : 'Open to reviews'}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Clickable Thumbnail Strip */}
      {count > 1 ? (
        <div
          className="flex items-center gap-2.5 overflow-x-auto border-b bg-slate-50/90 px-4 py-3 sm:px-6"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          {slides.map((slide, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={slide.src}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`group relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-16 sm:w-28 ${
                  active
                    ? 'scale-[1.02] border-[var(--cms-primary)] ring-2 ring-[var(--cms-primary)]/25'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
                aria-label={`Select slide ${idx + 1}: ${slide.caption || ''}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.src}
                  alt={slide.caption || `Thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                {active ? (
                  <span className="absolute inset-x-0 bottom-0 h-1 bg-[var(--cms-primary)]" />
                ) : null}
              </button>
            );
          })}
          <span
            className="ml-auto hidden shrink-0 text-[11px] font-medium sm:inline"
            style={{ color: 'var(--cms-muted)' }}
          >
            {slides.some(
              (s) =>
                s.src.includes('/images/hospitals/real/') ||
                s.src.includes('/directory/gallery/'),
            )
              ? 'Public reference / uploaded campus photos · Credit & takedown on /credits'
              : 'Illustrative facility gallery · Swipe or click to enlarge'}
          </span>
        </div>
      ) : null}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen ? (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/92 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} full-screen photo viewer`}
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative flex w-full max-w-5xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex w-full items-center justify-between text-white">
              <div>
                <div className="text-sm font-semibold">{title}</div>
                <div className="text-xs text-white/75">
                  {activeSlide?.caption} ({safeIndex + 1} / {count})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close full-screen photo viewer"
                className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
              >
                ✕ Close
              </button>
            </div>

            <div className="relative w-full overflow-hidden rounded-2xl bg-black shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeSlide?.src}
                alt={`${title} — ${activeSlide?.caption || ''}`}
                className="max-h-[72vh] w-full object-contain"
              />
              {count > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl font-bold text-slate-900 shadow-lg hover:bg-white"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl font-bold text-slate-900 shadow-lg hover:bg-white"
                  >
                    ›
                  </button>
                </>
              ) : null}
            </div>

            {count > 1 ? (
              <div className="mt-4 flex max-w-full items-center gap-2 overflow-x-auto pb-1">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.src}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`h-14 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      idx === safeIndex
                        ? 'border-white opacity-100'
                        : 'border-transparent opacity-55 hover:opacity-90'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.src}
                      alt={slide.caption || `Photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
