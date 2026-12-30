'use client';

export function StarDisplay({
  rating,
  count,
  size = 16,
}: {
  rating: number;
  count?: number;
  size?: number;
}) {
  const safe = Math.max(0, Math.min(5, rating || 0));
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="inline-flex items-center gap-0.5" aria-label={`${safe.toFixed(1)} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = safe >= star - 0.25;
          return (
            <svg
              key={star}
              width={size}
              height={size}
              viewBox="0 0 24 24"
              fill={filled ? '#D97706' : 'none'}
              stroke={filled ? '#D97706' : '#CBD5E1'}
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z" />
            </svg>
          );
        })}
      </div>
      <span className="text-sm font-semibold">{safe > 0 ? safe.toFixed(1) : 'New'}</span>
      {count !== undefined ? (
        <span className="text-xs" style={{ color: 'var(--cms-muted)' }}>
          ({count})
        </span>
      ) : null}
    </div>
  );
}

export function StarPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Select rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            onClick={() => onChange(star)}
            className="rounded p-0.5 transition hover:scale-110"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill={active ? '#D97706' : 'none'}
              stroke={active ? '#D97706' : '#94A3B8'}
              strokeWidth="1.8"
            >
              <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z" />
            </svg>
          </button>
        );
      })}
      <span className="ml-2 text-sm font-medium" style={{ color: 'var(--cms-muted)' }}>
        {value}/5
      </span>
    </div>
  );
}
