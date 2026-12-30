'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { SearchableSelect } from '@/components/SearchableSelect';
import { api, clearSession } from '@/lib/api';
import { detectCurrentLocation } from '@/lib/location';

type PublicRole = { code: string; label: string };
type PublicCountry = {
  iso2: string;
  name: string;
  phoneCode: string;
};

export default function SignUpPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [role, setRole] = useState('');
  const [roles, setRoles] = useState<PublicRole[]>([]);
  const [countries, setCountries] = useState<PublicCountry[]>([]);
  const [account, setAccount] = useState({
    displayName: '',
    email: '',
    mobile: '',
    phone: '',
    password: '',
    confirmPassword: '',
    countryCode: 'IN',
  });

  useEffect(() => {
    clearSession();
    Promise.all([
      api<{ roles: PublicRole[] }>('/roles'),
      api<{ countries: PublicCountry[] }>('/locations/countries'),
    ])
      .then(async ([roleData, countryData]) => {
        setRoles(roleData.roles);
        setRole(roleData.roles[0]?.code ?? '');
        setCountries(countryData.countries);
        let nextCountry = countryData.countries.some((country) => country.iso2 === 'IN')
          ? 'IN'
          : countryData.countries[0]?.iso2 ?? '';
        try {
          const { detected } = await detectCurrentLocation();
          if (
            detected.country &&
            countryData.countries.some((country) => country.iso2 === detected.country?.iso2)
          ) {
            nextCountry = detected.country.iso2;
          }
        } catch {
          // Keep the timezone/default country if location detection is unavailable.
        }
        setAccount((current) => ({ ...current, countryCode: nextCountry }));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load form options'));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (account.password !== account.confirmPassword) {
      setError('Password and confirm password must match.');
      return;
    }
    if (!role) {
      setError('Select a role to continue.');
      return;
    }
    try {
      const result = await api<{
        email: string;
        verificationUrl?: string;
      }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: account.email,
          password: account.password,
          displayName: account.displayName,
          countryCode: account.countryCode.toUpperCase(),
          preferredLanguage: 'en',
          roles: [role],
          mobile: account.mobile,
          phone: account.phone || undefined,
          termsVersion: '1.0',
          privacyVersion: '1.0',
        }),
      });
      clearSession();
      const params = new URLSearchParams({ email: result.email });
      if (result.verificationUrl) params.set('link', result.verificationUrl);
      router.push(`/auth/check-email?${params.toString()}`);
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
          Choose one role. After registration, verify your email. Profile fields open only after you
          click the verification link and sign in.
        </p>
        <label className="mt-6 block text-sm">Display name</label>
        <input
          required
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={account.displayName}
          onChange={(event) => setAccount({ ...account, displayName: event.target.value })}
        />
        <label className="mt-4 block text-sm">Email</label>
        <input
          type="email"
          required
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={account.email}
          onChange={(event) => setAccount({ ...account, email: event.target.value })}
        />
        <label className="mt-4 block text-sm">Mobile number</label>
        <input
          required
          inputMode="tel"
          placeholder="9876543210 or +919876543210"
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={account.mobile}
          onChange={(event) => setAccount({ ...account, mobile: event.target.value })}
        />
        <label className="mt-4 block text-sm">Phone number (optional)</label>
        <input
          inputMode="tel"
          placeholder="Landline or alternate phone"
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={account.phone}
          onChange={(event) => setAccount({ ...account, phone: event.target.value })}
        />
        <label className="mt-4 block text-sm">Password</label>
        <input
          type="password"
          required
          minLength={10}
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={account.password}
          onChange={(event) => setAccount({ ...account, password: event.target.value })}
        />
        <label className="mt-4 block text-sm">Confirm password</label>
        <input
          type="password"
          required
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={account.confirmPassword}
          onChange={(event) => setAccount({ ...account, confirmPassword: event.target.value })}
        />
        <div className="mt-4">
          <SearchableSelect
            label="Country"
            required
            value={account.countryCode}
            options={countries.map((country) => ({
              value: country.iso2,
              label: `${country.name} (${country.iso2}) +${country.phoneCode}`,
            }))}
            onChange={(countryCode) => setAccount({ ...account, countryCode })}
          />
        </div>
        <fieldset className="mt-4">
          <legend className="text-sm">Role</legend>
          <div className="mt-2 grid gap-2">
            {roles.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No roles are open for registration.</p>
            ) : (
              roles.map((item) => (
                <label key={item.code} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="role"
                    checked={role === item.code}
                    onChange={() => setRole(item.code)}
                  />
                  {item.label}
                </label>
              ))
            )}
          </div>
        </fieldset>
        {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
        <button
          disabled={!role}
          className="mt-6 w-full rounded-full bg-[var(--brand)] py-3 text-white disabled:opacity-50"
        >
          Create account
        </button>
      </form>
    </main>
  );
}
