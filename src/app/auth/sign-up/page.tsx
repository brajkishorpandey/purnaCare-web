'use client';

import Link from 'next/link';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SearchableSelect } from '@/components/SearchableSelect';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { api, clearSession } from '@/lib/api';
import { detectCurrentLocation } from '@/lib/location';

type PublicRole = { code: string; label: string };
type PublicCountry = {
  iso2: string;
  name: string;
  phoneCode: string;
  flag?: string | null;
};

function countryFlagUrl(country: { iso2: string; flag?: string | null }) {
  return country.flag || `/images/flags/${country.iso2.toLowerCase()}.svg`;
}

const ROLE_TAGLINES: Record<string, string> = {
  PATIENT: 'Find specialists, plan care journeys & message providers free',
  HOSPITAL: 'Showcase departments, international patient desk & packages',
  DOCTOR: 'List specialties, languages, consult options & credentials',
  NURSE: 'Offer ICU, bedside, post-op or home-visit nursing care',
  CAREGIVER: 'Provide elder companionship & daily recovery support',
  PHYSIOTHERAPIST: 'Share orthopedic, neuro & home rehab expertise',
  MEDICAL_TOURISM_FACILITATOR: 'Coordinate cross-border care & interpreters',
  TRAVEL_AGENCY: 'Support medical flights, visas & companion travel',
  HOTEL: 'List wheelchair-friendly recovery stays near hospitals',
  AMBULANCE: 'Provide patient transport & inter-facility escorts',
  VOLUNTEER: 'Help travelling families with language & local guidance',
};

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, t, href } = useLocale();
  const preselectedRole = (searchParams.get('role') || '').toUpperCase();

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('');
  const [roles, setRoles] = useState<PublicRole[]>([]);
  const [countries, setCountries] = useState<PublicCountry[]>([]);
  const [dialCountryCode, setDialCountryCode] = useState('IN');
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
      api<{ roles: PublicRole[] }>(`/roles?lang=${encodeURIComponent(locale)}`),
      api<{ countries: PublicCountry[] }>('/locations/countries'),
    ])
      .then(async ([roleData, countryData]) => {
        setRoles(roleData.roles);
        const matchedQueryRole = roleData.roles.find(
          (item) => item.code === preselectedRole,
        );
        setRole(
          (prev) =>
            (prev && roleData.roles.some((r) => r.code === prev)
              ? prev
              : undefined) ??
            matchedQueryRole?.code ??
            roleData.roles[0]?.code ??
            '',
        );
        setCountries(countryData.countries);
        let nextCountry = countryData.countries.some(
          (country) => country.iso2 === 'IN',
        )
          ? 'IN'
          : countryData.countries[0]?.iso2 ?? '';
        try {
          const { detected } = await detectCurrentLocation();
          if (
            detected.country &&
            countryData.countries.some(
              (country) => country.iso2 === detected.country?.iso2,
            )
          ) {
            nextCountry = detected.country.iso2;
          }
        } catch {
          // Keep default country if geolocation is unavailable.
        }
        setAccount((current) => ({ ...current, countryCode: nextCountry }));
        setDialCountryCode(nextCountry);
      })
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : 'Unable to load form options',
        ),
      );
  }, [preselectedRole, locale]);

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
    setSubmitting(true);
    try {
      const selectedDial = countries.find(
        (c) => c.iso2 === (dialCountryCode || account.countryCode),
      );
      const trimmedMobile = account.mobile.trim();
      const formattedMobile =
        trimmedMobile.startsWith('+') || !selectedDial?.phoneCode
          ? trimmedMobile
          : `+${selectedDial.phoneCode.replace(/^\+/, '')}${trimmedMobile.replace(/^0+/, '')}`;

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
          preferredLanguage: locale,
          roles: [role],
          mobile: formattedMobile,
          phone: account.phone || undefined,
          termsVersion: '1.0',
          privacyVersion: '1.0',
        }),
      });
      clearSession();
      const params = new URLSearchParams({ email: result.email });
      if (result.verificationUrl) params.set('link', result.verificationUrl);
      router.push(href(`/auth/check-email?${params.toString()}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="mx-auto mt-6 grid max-w-6xl overflow-hidden rounded-3xl border bg-white shadow-xl lg:grid-cols-12"
      style={{ borderColor: 'var(--cms-border)' }}
    >
      {/* Left Social Proof & Psychological Trust Column */}
      <aside
        className="flex flex-col justify-between p-8 text-white sm:p-10 lg:col-span-5"
        style={{
          background:
            'linear-gradient(155deg, var(--cms-primary-dark) 0%, var(--cms-primary) 55%, var(--cms-secondary) 100%)',
        }}
      >
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            100% Free Global Healthcare Community
          </span>
          <h2 className="cms-heading mt-5 text-2xl font-bold leading-snug sm:text-3xl">
            Join Clinicians, Hospitals & Families Across 250 Countries
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Whether you are seeking trusted specialist care or offering your
            clinical, caregiving, or medical travel services, PurnaCare gives you
            a dignified profile with zero middleman fees.
          </p>

          <div className="mt-7 space-y-4 text-sm">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="font-semibold text-emerald-200">
                ✓ Forever Free — No Hidden Catch
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/85">
                Every member receives the Free Plan with no credit card, no
                lead-buying fees, and no pay-to-rank directory bias.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="font-semibold text-emerald-200">
                ✓ Masked Mobile & 2FA Email OTP
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/85">
                Your phone number is masked by default (`••••••3210`) and can be
                hidden completely whenever you prefer.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="font-semibold text-emerald-200">
                ✓ 3-Step Guided Onboarding
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/85">
                1. Create account → 2. Verify email → 3. Complete your tabbed,
                step-by-step role profile at your own pace.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/20 pt-5 text-xs text-white/80">
          Serving healthcare hubs in India, Singapore, UAE, UK, Germany,
          Thailand, USA, Turkey & 240+ more countries.
        </div>
      </aside>

      {/* Right Registration Form */}
      <form
        onSubmit={onSubmit}
        className="p-7 sm:p-10 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="cms-heading text-2xl font-bold sm:text-3xl">
            {t.nav.joinFree}
          </h1>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            Takes 60 seconds
          </span>
        </div>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--cms-muted)' }}>
          Choose your primary community role below. After verifying your email,
          you’ll unlock your guided multi-step profile.
        </p>

        {/* Visual Role Cards */}
        <fieldset className="mt-5">
          <legend className="text-sm font-semibold">
            1. Select your healthcare or community role *
          </legend>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {roles.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--cms-muted)' }}>
                Loading available roles…
              </p>
            ) : (
              roles.map((item) => {
                const selected = role === item.code;
                return (
                  <label
                    key={item.code}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-[var(--cms-primary)] bg-[var(--cms-tint)] ring-2 ring-[var(--cms-primary)]/15'
                        : 'hover:bg-slate-50'
                    }`}
                    style={
                      selected ? undefined : { borderColor: 'var(--cms-border)' }
                    }
                  >
                    <input
                      type="radio"
                      name="role"
                      checked={selected}
                      onChange={() => setRole(item.code)}
                      className="mt-1 accent-[var(--cms-primary)]"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">
                        {item.label}
                      </span>
                      {ROLE_TAGLINES[item.code] ? (
                        <span
                          className="mt-0.5 block text-xs leading-snug"
                          style={{ color: 'var(--cms-muted)' }}
                        >
                          {ROLE_TAGLINES[item.code]}
                        </span>
                      ) : null}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </fieldset>

        {/* Account Details Grid */}
        <div className="mt-6 border-t pt-6" style={{ borderColor: 'var(--cms-border)' }}>
          <p className="text-sm font-semibold">2. Your account & contact details</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="signup-name"
                className="block text-sm font-medium"
              >
                Full name or institution *
              </label>
              <input
                id="signup-name"
                name="displayName"
                autoComplete="name"
                required
                placeholder="Dr. Ananya Rao / Prana Hospital"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--cms-primary)]"
                style={{ borderColor: 'var(--cms-border)' }}
                value={account.displayName}
                onChange={(event) =>
                  setAccount({ ...account, displayName: event.target.value })
                }
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-sm font-medium"
              >
                Email address *
              </label>
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@hospital.org"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--cms-primary)]"
                style={{ borderColor: 'var(--cms-border)' }}
                value={account.email}
                onChange={(event) =>
                  setAccount({ ...account, email: event.target.value })
                }
              />
            </div>
          </div>

          <div className="mt-4">
            <SearchableSelect
              label="Country"
              required
              value={account.countryCode}
              options={countries.map((country) => ({
                value: country.iso2,
                label: `${country.name} (${country.iso2}) +${country.phoneCode}`,
                iconUrl: countryFlagUrl(country),
              }))}
              onChange={(countryCode) => {
                setAccount({ ...account, countryCode });
                setDialCountryCode(countryCode);
              }}
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="signup-mobile"
                className="block text-sm font-medium"
              >
                Mobile number (masked by default) *
              </label>
              <div className="mt-1 flex items-stretch gap-2">
                <div className="w-32 shrink-0">
                  <SearchableSelect
                    ariaLabel="Country code"
                    value={dialCountryCode || account.countryCode}
                    compactTriggerLabel={(() => {
                      const found = countries.find(
                        (c) =>
                          c.iso2 === (dialCountryCode || account.countryCode),
                      );
                      return found ? `+${found.phoneCode}` : '+91';
                    })()}
                    dropdownWidthClass="w-72"
                    options={countries.map((country) => ({
                      value: country.iso2,
                      label: `+${country.phoneCode} · ${country.name} (${country.iso2})`,
                      iconUrl: countryFlagUrl(country),
                    }))}
                    onChange={(iso2) => setDialCountryCode(iso2)}
                  />
                </div>
                <input
                  id="signup-mobile"
                  name="mobile"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="9876543210"
                  className="min-w-0 flex-1 rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-[var(--cms-primary)]"
                  style={{ borderColor: 'var(--cms-border)' }}
                  value={account.mobile}
                  onChange={(event) =>
                    setAccount({ ...account, mobile: event.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-phone"
                className="block text-sm font-medium"
              >
                Alternate / desk phone (optional)
              </label>
              <input
                id="signup-phone"
                name="phone"
                inputMode="tel"
                placeholder="Clinic desk or landline"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--cms-primary)]"
                style={{ borderColor: 'var(--cms-border)' }}
                value={account.phone}
                onChange={(event) =>
                  setAccount({ ...account, phone: event.target.value })
                }
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="signup-password"
                className="block text-sm font-medium"
              >
                Password (min 10 chars) *
              </label>
              <div className="relative mt-1">
                <input
                  id="signup-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={10}
                  placeholder="At least 10 characters"
                  className="w-full rounded-xl border py-2.5 pl-3.5 pr-14 text-sm outline-none focus:border-[var(--cms-primary)]"
                  style={{ borderColor: 'var(--cms-border)' }}
                  value={account.password}
                  onChange={(event) =>
                    setAccount({ ...account, password: event.target.value })
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium hover:underline"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-confirm-password"
                className="block text-sm font-medium"
              >
                Confirm password *
              </label>
              <input
                id="signup-confirm-password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                placeholder="Repeat password"
                className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--cms-primary)]"
                style={{ borderColor: 'var(--cms-border)' }}
                value={account.confirmPassword}
                onChange={(event) =>
                  setAccount({
                    ...account,
                    confirmPassword: event.target.value,
                  })
                }
              />
            </div>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={!role || submitting}
          className="mt-6 w-full py-3.5 text-sm font-semibold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
          style={{
            backgroundColor: 'var(--cms-primary)',
            borderRadius: 'var(--cms-btn-radius)',
          }}
        >
          {submitting
            ? 'Creating your free account…'
            : 'Create Free Account & Verify Email →'}
        </button>

        <p
          className="mt-4 text-center text-xs"
          style={{ color: 'var(--cms-muted)' }}
        >
          By joining, you agree to our{' '}
          <Link href={href('/terms')} className="underline">
            {t.nav.terms}
          </Link>{' '}
          and{' '}
          <Link href={href('/privacy')} className="underline">
            {t.nav.privacy}
          </Link>
          . Already a member?{' '}
          <Link
            href={href('/auth/login')}
            className="font-semibold underline"
            style={{ color: 'var(--cms-primary)' }}
          >
            {t.nav.signIn}
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <main className="px-4 pb-16 pt-4">
      <Suspense>
        <SignUpForm />
      </Suspense>
    </main>
  );
}
