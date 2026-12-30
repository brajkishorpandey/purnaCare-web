'use client';

import { FormCategory, ProfileValues } from '@/lib/forms';

type Props = {
  categories: FormCategory[];
  values: ProfileValues;
  onChange: (fieldKey: string, value: unknown) => void;
  onUpload?: (fieldKey: string, file: File) => Promise<void>;
  hiddenFieldKeys?: string[];
};

export function DynamicFields({
  categories,
  values,
  onChange,
  onUpload,
  hiddenFieldKeys = [],
}: Props) {
  return (
    <div className="space-y-8">
      {categories.map((category) => {
        const fields = category.fields.filter(
          (field) => !hiddenFieldKeys.includes(field.fieldKey),
        );
        if (fields.length === 0) return null;
        return (
        <section key={category.id} className="rounded-2xl border border-[var(--line)] p-4">
          <h3 className="text-lg">{category.label}</h3>
          {category.description ? (
            <p className="mt-1 text-sm text-[var(--muted)]">{category.description}</p>
          ) : null}
          <div className="mt-4 grid gap-4">
            {fields.map((field) => {
              const value = values[field.fieldKey];
              return (
                <label key={field.id} className="block text-sm">
                  <span>
                    {field.label}
                    {field.required ? ' *' : ''}
                  </span>
                  {field.helpText ? (
                    <span className="mt-1 block text-xs text-[var(--muted)]">{field.helpText}</span>
                  ) : null}
                  {field.fieldType === 'TEXTAREA' ? (
                    <textarea
                      className="mt-1 w-full rounded-lg border px-3 py-2"
                      value={String(value ?? '')}
                      maxLength={field.maxLength ?? undefined}
                      placeholder={field.placeholder ?? undefined}
                      onChange={(event) => onChange(field.fieldKey, event.target.value)}
                    />
                  ) : null}
                  {['TEXT', 'EMAIL', 'PHONE', 'URL', 'DATE'].includes(field.fieldType) ? (
                    <input
                      className="mt-1 w-full rounded-lg border px-3 py-2"
                      type={
                        field.fieldType === 'EMAIL'
                          ? 'email'
                          : field.fieldType === 'DATE'
                            ? 'date'
                            : field.fieldType === 'URL'
                              ? 'url'
                              : 'text'
                      }
                      value={String(value ?? '')}
                      maxLength={field.maxLength ?? undefined}
                      placeholder={field.placeholder ?? undefined}
                      onChange={(event) => onChange(field.fieldKey, event.target.value)}
                    />
                  ) : null}
                  {field.fieldType === 'NUMBER' ? (
                    <input
                      className="mt-1 w-full rounded-lg border px-3 py-2"
                      type="number"
                      value={value === undefined || value === null ? '' : String(value)}
                      min={field.minValue ?? undefined}
                      max={field.maxValue ?? undefined}
                      onChange={(event) =>
                        onChange(
                          field.fieldKey,
                          event.target.value === '' ? '' : Number(event.target.value),
                        )
                      }
                    />
                  ) : null}
                  {field.fieldType === 'SELECT' ? (
                    <select
                      className="mt-1 w-full rounded-lg border px-3 py-2"
                      value={String(value ?? '')}
                      onChange={(event) => onChange(field.fieldKey, event.target.value)}
                    >
                      <option value="">Select</option>
                      {(field.options ?? []).map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  {field.fieldType === 'MULTISELECT' ? (
                    <div className="mt-2 grid gap-2">
                      {(field.options ?? []).map((option) => {
                        const selected = Array.isArray(value) ? value.map(String) : [];
                        return (
                          <label key={option.value} className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={selected.includes(option.value)}
                              onChange={(event) => {
                                const next = event.target.checked
                                  ? [...selected, option.value]
                                  : selected.filter((item) => item !== option.value);
                                onChange(field.fieldKey, next);
                              }}
                            />
                            {option.label}
                          </label>
                        );
                      })}
                    </div>
                  ) : null}
                  {field.fieldType === 'BOOLEAN' ? (
                    <input
                      className="mt-2"
                      type="checkbox"
                      checked={value === true}
                      onChange={(event) => onChange(field.fieldKey, event.target.checked)}
                    />
                  ) : null}
                  {field.fieldType === 'IMAGE' || field.fieldType === 'FILE' ? (
                    <div className="mt-2">
                      {onUpload ? (
                        <input
                          type="file"
                          accept={field.fieldType === 'IMAGE' ? 'image/*' : 'image/*,.pdf'}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void onUpload(field.fieldKey, file);
                          }}
                        />
                      ) : (
                        <p className="text-xs text-[var(--muted)]">
                          Sign in after registration to upload this file.
                        </p>
                      )}
                      {typeof value === 'string' && value ? (
                        <p className="mt-1 text-xs">Uploaded file id: {value}</p>
                      ) : null}
                    </div>
                  ) : null}
                </label>
              );
            })}
          </div>
        </section>
        );
      })}
    </div>
  );
}
