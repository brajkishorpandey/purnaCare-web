'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';

export type SearchOption = {
  value: string;
  label: string;
  searchText?: string;
  iconUrl?: string | null;
};

type Props = {
  label?: string;
  ariaLabel?: string;
  value: string;
  options: SearchOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  noMatchesLabel?: string;
  required?: boolean;
  disabled?: boolean;
  allowOther?: boolean;
  otherLabel?: string;
  compactTriggerLabel?: string;
  dropdownWidthClass?: string;
  onChange: (value: string) => void;
  onSearch?: (query: string) => void;
};

export function SearchableSelect({
  label,
  ariaLabel,
  value,
  options,
  placeholder,
  searchPlaceholder,
  noMatchesLabel,
  required,
  disabled,
  allowOther,
  otherLabel,
  compactTriggerLabel,
  dropdownWidthClass = 'w-full',
  onChange,
  onSearch,
}: Props) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const resolvedPlaceholder = placeholder || t.directory.typeToSearch;
  const resolvedSearchPlaceholder =
    searchPlaceholder || t.directory.typeToSearch;
  const resolvedNoMatches = noMatchesLabel || t.directory.noMatches;
  const resolvedOther = otherLabel || t.directory.otherOption;

  const selected = options.find((option) => option.value === value);
  const display =
    value === 'OTHER'
      ? resolvedOther
      : compactTriggerLabel || selected?.label || (value ? value : '');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = needle
      ? options.filter((option) => {
          const hay = `${option.label} ${option.searchText || ''}`.toLowerCase();
          return hay.includes(needle);
        })
      : options;
    return allowOther
      ? [...list, { value: 'OTHER', label: resolvedOther }]
      : list;
  }, [allowOther, options, resolvedOther, query]);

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
      {label ? (
        <span>
          {label}
          {required ? ' *' : ''}
        </span>
      ) : null}
      <button
        type="button"
        aria-label={ariaLabel || label || resolvedPlaceholder}
        disabled={disabled}
        className={`${label ? 'mt-1 ' : ''}flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left disabled:opacity-50`}
        style={{ borderColor: 'var(--cms-border)' }}
        onClick={() => {
          if (disabled) return;
          setOpen((current) => !current);
          setQuery('');
        }}
      >
        <span
          className={`flex min-w-0 items-center gap-2 truncate ${
            display ? '' : 'text-[var(--muted)]'
          }`}
        >
          {selected?.iconUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selected.iconUrl}
              alt=""
              width={20}
              height={15}
              className="h-[15px] w-5 shrink-0 rounded-[2px] border border-slate-200 object-cover"
            />
          ) : null}
          <span className="truncate">{display || resolvedPlaceholder}</span>
        </span>
        <span aria-hidden className="shrink-0">
          ▾
        </span>
      </button>
      {open ? (
        <div
          className={`absolute start-0 z-30 mt-1 ${dropdownWidthClass} rounded-lg border bg-white shadow-xl`}
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <input
            autoFocus
            className="w-full border-b px-3 py-2 outline-none"
            style={{ borderColor: 'var(--cms-border)' }}
            placeholder={resolvedSearchPlaceholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              onSearch?.(event.target.value);
            }}
          />
          <ul className="max-h-56 overflow-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-[var(--muted)]">
                {resolvedNoMatches}
              </li>
            ) : (
              filtered.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-[var(--bg)] ${
                      option.value === value ? 'bg-[var(--bg)] font-semibold' : ''
                    }`}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                      setQuery('');
                    }}
                  >
                    {option.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={option.iconUrl}
                        alt=""
                        width={20}
                        height={15}
                        className="h-[15px] w-5 shrink-0 rounded-[2px] border border-slate-200 object-cover"
                      />
                    ) : null}
                    <span className="truncate">{option.label}</span>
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
