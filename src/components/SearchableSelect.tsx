'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export type SearchOption = {
  value: string;
  label: string;
};

type Props = {
  label: string;
  value: string;
  options: SearchOption[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  allowOther?: boolean;
  otherLabel?: string;
  onChange: (value: string) => void;
  onSearch?: (query: string) => void;
};

export function SearchableSelect({
  label,
  value,
  options,
  placeholder = 'Search and select',
  required,
  disabled,
  allowOther,
  otherLabel = 'Other',
  onChange,
  onSearch,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((option) => option.value === value);
  const display =
    value === 'OTHER' ? otherLabel : selected?.label || (value ? value : '');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = needle
      ? options.filter((option) => option.label.toLowerCase().includes(needle))
      : options;
    return allowOther ? [...list, { value: 'OTHER', label: otherLabel }] : list;
  }, [allowOther, options, otherLabel, query]);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div ref={rootRef} className="relative block text-sm">
      <span>
        {label}
        {required ? ' *' : ''}
      </span>
      <button
        type="button"
        disabled={disabled}
        className="mt-1 flex w-full items-center justify-between rounded-lg border bg-white px-3 py-2 text-left disabled:opacity-50"
        onClick={() => {
          if (disabled) return;
          setOpen((current) => !current);
          setQuery('');
        }}
      >
        <span className={display ? '' : 'text-[var(--muted)]'}>
          {display || placeholder}
        </span>
        <span aria-hidden>▾</span>
      </button>
      {open ? (
        <div className="absolute z-20 mt-1 w-full rounded-lg border bg-white shadow-lg">
          <input
            autoFocus
            className="w-full border-b px-3 py-2 outline-none"
            placeholder="Type to search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              onSearch?.(event.target.value);
            }}
          />
          <ul className="max-h-56 overflow-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-[var(--muted)]">No matches</li>
            ) : (
              filtered.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    className={`w-full px-3 py-2 text-left hover:bg-[var(--bg)] ${
                      option.value === value ? 'bg-[var(--bg)]' : ''
                    }`}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                      setQuery('');
                    }}
                  >
                    {option.label}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
