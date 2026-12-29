'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { api, setSession } from '@/lib/api';

const ROLES = [
  ['PATIENT', 'Patient'],
  ['HOSPITAL', 'Hospital'],
  ['DOCTOR', 'Doctor'],
  ['NURSE', 'Nurse'],
  ['CAREGIVER', 'Caregiver'],
  ['PHYSIOTHERAPIST', 'Physiotherapist'],
  ['MEDICAL_TOURISM_FACILITATOR', 'Medical Tourism Facilitator'],
  ['TRAVEL_AGENCY', 'Travel Agency'],
  ['HOTEL', 'Hotel / Accommodation Provider'],
  ['AMBULANCE', 'Ambulance / Transportation Provider'],
  ['VOLUNTEER', 'Volunteer'],
] as const;

export default function SignUpPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [roles, setRoles] = useState<string[]>(['PATIENT']);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ accessToken: string; refreshToken: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
          displayName: form.get('displayName'),
          countryCode: String(form.get('countryCode') || 'IN').toUpperCase(),
          preferredLanguage: form.get('preferredLanguage') || 'en',
          roles,
          termsVersion: '1.0',
          privacyVersion: '1.0',
        }),
      });
      setSession(result.accessToken, result.refreshToken);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    }
  }

  return (
    <main>
      <SiteHeader />
      <form onSubmit={onSubmit} className="mx-auto mt-10 max-w-xl rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-3xl">Create your free account</h1>
        <p className="mt-2 text-[var(--muted)]">
          No plan selection is required. Every new account is assigned the Free plan automatically.
        </p>
        <label className="mt-6 block text-sm">Display name</label>
        <input name="displayName" required className="mt-1 w-full rounded-lg border px-3 py-2" />
        <label className="mt-4 block text-sm">Email</label>
        <input name="email" type="email" required className="mt-1 w-full rounded-lg border px-3 py-2" />
        <label className="mt-4 block text-sm">Password</label>
        <input name="password" type="password" required className="mt-1 w-full rounded-lg border px-3 py-2" />
        <label className="mt-4 block text-sm">Country code</label>
        <input name="countryCode" defaultValue="IN" className="mt-1 w-full rounded-lg border px-3 py-2" />
        <input type="hidden" name="preferredLanguage" value="en" />
        <fieldset className="mt-4">
          <legend className="text-sm">Roles</legend>
          <div className="mt-2 grid gap-2">
            {ROLES.map(([code, label]) => (
              <label key={code} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={roles.includes(code)}
                  onChange={(event) => {
                    setRoles((current) =>
                      event.target.checked
                        ? [...current, code]
                        : current.filter((item) => item !== code),
                    );
                  }}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
        <button className="mt-6 w-full rounded-full bg-[var(--brand)] py-3 text-white">
          Register
        </button>
      </form>
    </main>
  );
}
