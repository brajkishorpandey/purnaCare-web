'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DynamicFields } from '@/components/DynamicFields';
import { ProfileDescriptionsEditor } from '@/components/ProfileDescriptionsEditor';
import { ProfileGalleryManager } from '@/components/ProfileGalleryManager';
import { ProfilePrivacyAndDeletion } from '@/components/directory/ProfilePrivacyAndDeletion';
import { useLocale } from '@/components/i18n/LocaleProvider';
import {
  AddressFields,
  AddressValue,
  addressIsComplete,
  emptyAddress,
  toAddressPayload,
} from '@/components/AddressFields';
import { api, getToken } from '@/lib/api';
import { detectCurrentLocation } from '@/lib/location';
import { FormCategory, FormField, ProfileValues, RoleForm } from '@/lib/forms';

const ADDRESS_FIELD_KEYS = ['city', 'address', 'region', 'postal_code'];
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type ProfilePayload = {
  role: string;
  status: string;
  completenessPct: number;
  values: ProfileValues;
  form: RoleForm;
};

type MainTab = 'identity' | 'address' | 'role' | 'privacy';

function isFieldFilled(field: FormField, value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (field.fieldType === 'BOOLEAN') return value === true;
  if (field.fieldType === 'MULTISELECT') {
    return Array.isArray(value) && value.length > 0;
  }
  if (field.fieldType === 'NUMBER') {
    return value !== '' && !Number.isNaN(Number(value));
  }
  return String(value).trim().length > 0;
}

export default function ProfilePage() {
  const router = useRouter();
  const { locale, href } = useLocale();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profiles, setProfiles] = useState<ProfilePayload[]>([]);
  const [activeRole, setActiveRole] = useState('');
  const [values, setValues] = useState<ProfileValues>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [avatars, setAvatars] = useState<Array<{ key: string; label: string }>>(
    [],
  );
  const [avatarKey, setAvatarKey] = useState<string | null>(null);
  const [hasCustomPhoto, setHasCustomPhoto] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [isVerifiedBadge, setIsVerifiedBadge] = useState(false);
  const [userId, setUserId] = useState<string>('');
  const [address, setAddress] = useState<AddressValue>(emptyAddress());
  const [addressSavedInDb, setAddressSavedInDb] = useState(false);

  // Tabbed & Multi-Step Wizard State
  const [activeTab, setActiveTab] = useState<MainTab>('identity');
  const [roleCategoryStep, setRoleCategoryStep] = useState(0);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [initializedTab, setInitializedTab] = useState(false);

  async function load(preserveRole?: string) {
    const [data, me, avatarData, savedAddress] = await Promise.all([
      api<{ profiles: ProfilePayload[] }>(
        `/me/profiles?lang=${encodeURIComponent(locale)}`,
      ),
      api<{
        id: string;
        displayName: string;
        avatarKey?: string | null;
        profilePhotoFileId?: string | null;
        isVerifiedBadge?: boolean;
        countryCode: string;
      }>('/me'),
      api<{ avatars: Array<{ key: string; label: string }> }>('/avatars'),
      api<{
        countryCode: string;
        stateId: number | null;
        stateName: string | null;
        districtId: number | null;
        districtName: string | null;
        cityId: number | null;
        cityName: string | null;
        addressLine1: string | null;
        addressLine2: string | null;
        postalCode: string | null;
        complete: boolean;
      }>('/me/address'),
    ]);

    setProfiles(data.profiles);
    setUserId(me.id);
    setDisplayName(me.displayName);
    setAvatarKey(me.avatarKey ?? null);
    setHasCustomPhoto(Boolean(me.profilePhotoFileId));
    setIsVerifiedBadge(Boolean(me.isVerifiedBadge));
    setAvatars(avatarData.avatars);
    setAddressSavedInDb(Boolean(savedAddress.complete));

    const targetProfile =
      data.profiles.find((p) => p.role === preserveRole) ?? data.profiles[0];
    if (targetProfile) {
      setActiveRole(targetProfile.role);
      setValues(targetProfile.values);
    }

    const nextAddress: AddressValue = {
      countryCode: savedAddress.countryCode || me.countryCode,
      stateId: savedAddress.stateId
        ? String(savedAddress.stateId)
        : savedAddress.stateName
          ? 'OTHER'
          : '',
      stateName: savedAddress.stateName ?? '',
      districtId: savedAddress.districtId
        ? String(savedAddress.districtId)
        : savedAddress.districtName
          ? 'OTHER'
          : '',
      districtName: savedAddress.districtName ?? '',
      cityId: savedAddress.cityId
        ? String(savedAddress.cityId)
        : savedAddress.cityName
          ? 'OTHER'
          : '',
      cityName: savedAddress.cityName ?? '',
      addressLine1: savedAddress.addressLine1 ?? '',
      addressLine2: savedAddress.addressLine2 ?? '',
      postalCode: savedAddress.postalCode ?? '',
    };

    if (!savedAddress.stateId && !savedAddress.cityId) {
      try {
        const { detected, coords } = await detectCurrentLocation();
        if (detected.country?.iso2 === nextAddress.countryCode) {
          nextAddress.stateId = detected.state
            ? String(detected.state.id)
            : nextAddress.stateId;
          nextAddress.stateName = detected.state?.name ?? nextAddress.stateName;
          nextAddress.districtId = detected.district
            ? String(detected.district.id)
            : nextAddress.districtId;
          nextAddress.districtName =
            detected.district?.name ?? nextAddress.districtName;
          nextAddress.cityId = detected.city
            ? String(detected.city.id)
            : nextAddress.cityId;
          nextAddress.cityName = detected.city?.name ?? nextAddress.cityName;
          nextAddress.latitude = coords?.latitude ?? null;
          nextAddress.longitude = coords?.longitude ?? null;
        }
      } catch {
        // Users can still select state, district, and city manually.
      }
    }

    setAddress(nextAddress);

    if (!initializedTab) {
      if (!savedAddress.complete) {
        setActiveTab('address');
      } else if ((targetProfile?.completenessPct ?? 0) < 100) {
        setActiveTab('role');
      } else {
        setActiveTab('identity');
      }
      setInitializedTab(true);
    }
    setLoading(false);
  }

  useEffect(() => {
    load(activeRole || undefined).catch(() => router.push(href('/auth/login')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, locale]);

  const current = profiles.find((profile) => profile.role === activeRole);

  const visibleCategories: FormCategory[] = useMemo(() => {
    if (!current) return [];
    return current.form.categories
      .map((cat) => ({
        ...cat,
        fields: cat.fields.filter(
          (f) => !ADDRESS_FIELD_KEYS.includes(f.fieldKey),
        ),
      }))
      .filter((cat) => cat.fields.length > 0);
  }, [current]);

  useEffect(() => {
    if (roleCategoryStep >= visibleCategories.length) {
      setRoleCategoryStep(0);
    }
  }, [roleCategoryStep, visibleCategories.length]);

  const addressReady = addressIsComplete(address);
  const overallCompleteness = current?.completenessPct ?? 0;

  async function upload(fieldKey: string, file: File) {
    const token = getToken();
    const body = new FormData();
    body.append('file', file);
    const response = await fetch(`${API_URL}/me/uploads`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Upload failed');
    }
    setValues((currentValues) => ({ ...currentValues, [fieldKey]: data.id }));
    setMessage('Document / image uploaded.');
  }

  async function handleSaveAddress(advanceToRoleStep: boolean) {
    setError('');
    setMessage('');
    if (!addressIsComplete(address)) {
      setError(
        'Please complete country, state/province, city, address line 1, and ZIP / postal code.',
      );
      return;
    }
    setSaving(true);
    try {
      await api('/me/address', {
        method: 'PUT',
        body: JSON.stringify(toAddressPayload(address)),
      });
      setAddressSavedInDb(true);
      if (advanceToRoleStep) {
        setMessage('Address saved! Now complete your role profile sections.');
        setActiveTab('role');
        setRoleCategoryStep(0);
      } else {
        setMessage('Location & address saved.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save address');
    } finally {
      setSaving(false);
    }
  }

  function missingRequiredInCategory(category?: FormCategory): string[] {
    if (!category) return [];
    return category.fields
      .filter((f) => f.required && !isFieldFilled(f, values[f.fieldKey]))
      .map((f) => f.label);
  }

  async function persistRoleProfile(isDraft: boolean): Promise<ProfilePayload | null> {
    if (!addressIsComplete(address)) {
      setActiveTab('address');
      throw new Error(
        'Save your Location & Address in Step 2 before saving role profile details.',
      );
    }
    await api('/me/address', {
      method: 'PUT',
      body: JSON.stringify(toAddressPayload(address)),
    });
    setAddressSavedInDb(true);

    const saved = await api<ProfilePayload>(`/me/profiles/${activeRole}`, {
      method: 'PUT',
      body: JSON.stringify({ values, draft: isDraft }),
    });
    await load(activeRole);
    setValues(saved.values);
    return saved;
  }

  async function handleNextRoleStep() {
    setError('');
    setMessage('');
    const currentCategory = visibleCategories[roleCategoryStep];
    const missingHere = missingRequiredInCategory(currentCategory);
    if (missingHere.length > 0) {
      setError(
        `Complete required fields in "${currentCategory.label}" first: ${missingHere.join(', ')}`,
      );
      return;
    }

    const isLastCategory = roleCategoryStep >= visibleCategories.length - 1;
    setSaving(true);
    try {
      const saved = await persistRoleProfile(!isLastCategory);
      if (!saved) return;
      if (!isLastCategory) {
        setRoleCategoryStep((prev) => prev + 1);
        setMessage(
          `Step ${roleCategoryStep + 1} saved (${saved.completenessPct}% overall).`,
        );
      } else {
        setMessage(
          `Role profile saved! Completeness: ${saved.completenessPct}%. Review your privacy preferences next.`,
        );
        setActiveTab('privacy');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveDraft() {
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const saved = await persistRoleProfile(true);
      if (saved) {
        setMessage(
          `Draft progress saved (${saved.completenessPct}% complete).`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save draft');
    } finally {
      setSaving(false);
    }
  }

  async function handleFinalProfileSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const saved = await persistRoleProfile(false);
      if (saved) {
        setMessage(`Saved. Profile completeness: ${saved.completenessPct}%`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  }

  const mainTabs: Array<{
    id: MainTab;
    stepNum: number;
    title: string;
    subtitle: string;
    badge: string;
    done: boolean;
  }> = [
    {
      id: 'identity',
      stepNum: 1,
      title: 'Identity & Photo',
      subtitle: 'Avatar or profile photo',
      badge: avatarKey || hasCustomPhoto ? '✓ Set' : 'Optional',
      done: Boolean(avatarKey || hasCustomPhoto),
    },
    {
      id: 'address',
      stepNum: 2,
      title: 'Location & Address',
      subtitle: 'Country, state, district & city',
      badge: addressSavedInDb && addressReady ? '✓ Saved' : 'Required',
      done: addressSavedInDb && addressReady,
    },
    {
      id: 'role',
      stepNum: 3,
      title: 'Role Profile Wizard',
      subtitle: `${visibleCategories.length || 1} guided ${
        visibleCategories.length === 1 ? 'section' : 'sections'
      }`,
      badge: `${overallCompleteness}%`,
      done: overallCompleteness === 100,
    },
    {
      id: 'privacy',
      stepNum: 4,
      title: 'Privacy & Account',
      subtitle: 'Masked phone & visibility',
      badge: 'Protected',
      done: true,
    },
  ];

  const currentTabIndex = mainTabs.findIndex((t) => t.id === activeTab);
  const activeCategory = visibleCategories[roleCategoryStep];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Top Clinical Profile Header & Progress Meter */}
      <div
        className="rounded-3xl border bg-white p-6 shadow-sm sm:p-8"
        style={{ borderColor: 'var(--cms-border)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--cms-tint)',
                  color: 'var(--cms-primary-dark)',
                }}
              >
                Guided Profile Setup
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isVerifiedBadge
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {isVerifiedBadge
                  ? 'Self-Declared · Admin Checked'
                  : 'Self-Declared'}
              </span>
            </div>
            <h1 className="cms-heading mt-2.5 text-2xl font-bold sm:text-3xl">
              {displayName
                ? `${displayName} — Complete Your Profile`
                : 'Complete your role profile'}
            </h1>
            <p
              className="mt-1 text-sm"
              style={{ color: 'var(--cms-muted)' }}
            >
              Move step-by-step or jump directly between tabs. Your privacy
              controls stay in your hands at every stage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dashboard"
              className="rounded-full border px-4 py-2 text-xs font-semibold transition hover:bg-slate-50"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              ← Dashboard
            </Link>
            {userId && activeRole && activeRole !== 'PATIENT' ? (
              <Link
                href={`/directory/${userId}`}
                className="rounded-full px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                View Public Directory Card →
              </Link>
            ) : null}
          </div>
        </div>

        {/* Active Role Pills + Completeness Bar */}
        <div className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-12 sm:items-center" style={{ borderColor: 'var(--cms-border)' }}>
          <div className="flex flex-wrap gap-2 sm:col-span-6">
            {profiles.map((profile) => {
              const isCurrent = profile.role === activeRole;
              return (
                <button
                  key={profile.role}
                  type="button"
                  onClick={() => {
                    setActiveRole(profile.role);
                    setValues(profile.values);
                    setRoleCategoryStep(0);
                    setMessage('');
                    setError('');
                  }}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    isCurrent
                      ? 'text-white shadow-sm'
                      : 'border bg-white hover:bg-slate-50'
                  }`}
                  style={
                    isCurrent
                      ? { backgroundColor: 'var(--cms-primary)' }
                      : { borderColor: 'var(--cms-border)' }
                  }
                >
                  {profile.role.replaceAll('_', ' ')} · {profile.completenessPct}%
                </button>
              );
            })}
          </div>

          <div className="sm:col-span-6">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span style={{ color: 'var(--cms-muted)' }}>
                Profile Strength · Step {currentTabIndex + 1} of{' '}
                {mainTabs.length}
              </span>
              <span
                style={{
                  color:
                    overallCompleteness === 100
                      ? '#059669'
                      : 'var(--cms-primary)',
                }}
              >
                {overallCompleteness}% Complete
              </span>
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(
                    overallCompleteness,
                    addressSavedInDb ? 25 : 10,
                  )}%`,
                  background:
                    overallCompleteness === 100
                      ? 'linear-gradient(90deg, #0D9488, #10B981)'
                      : 'linear-gradient(90deg, var(--cms-primary), var(--cms-accent))',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Step Tabs Bar */}
      <div
        role="tablist"
        aria-label="Profile completion steps"
        className="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {mainTabs.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setActiveTab(tab.id);
                setError('');
                setMessage('');
              }}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                selected
                  ? 'border-[var(--cms-primary)] bg-white shadow-md ring-2 ring-[var(--cms-primary)]/15'
                  : 'bg-white/80 hover:bg-white'
              }`}
              style={
                selected ? undefined : { borderColor: 'var(--cms-border)' }
              }
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    selected
                      ? 'bg-[var(--cms-primary)] text-white'
                      : tab.done
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {tab.done && !selected ? '✓' : tab.stepNum}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    tab.done
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {tab.badge}
                </span>
              </div>
              <div className="mt-3">
                <p className="text-sm font-semibold">{tab.title}</p>
                <p
                  className="mt-0.5 text-xs"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {tab.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Feedback Banners */}
      {error ? (
        <div
          role="alert"
          className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      ) : null}
      {message ? (
        <div
          role="status"
          className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          {message}
        </div>
      ) : null}

      {/* Step Panels */}
      {loading ? (
        <div
          className="mt-6 rounded-3xl border bg-white p-10 text-center text-sm"
          style={{ borderColor: 'var(--cms-border)', color: 'var(--cms-muted)' }}
        >
          Loading your guided profile steps…
        </div>
      ) : null}

      {/* TAB 1: Identity & Photo */}
      {!loading && activeTab === 'identity' ? (
        <section
          role="tabpanel"
          className="mt-6 rounded-3xl border bg-white p-6 shadow-sm sm:p-8"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--cms-primary)' }}
              >
                Step 1 of 4 · Identity & Photo
              </p>
              <h2 className="cms-heading mt-1 text-xl font-bold sm:text-2xl">
                Choose your profile avatar or upload a photo
              </h2>
              <p
                className="mt-1 text-sm"
                style={{ color: 'var(--cms-muted)' }}
              >
                Profiles with a friendly avatar or clinical headshot inspire
                stronger trust in the Care Directory. You can change or skip
                this anytime.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-12">
            <div className="md:col-span-7">
              <p className="text-sm font-semibold">
                Select an illustrated healthcare avatar
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                {avatars.map((avatar) => {
                  const active = avatarKey === avatar.key;
                  return (
                    <button
                      key={avatar.key}
                      type="button"
                      onClick={async () => {
                        setError('');
                        await api('/me/avatar', {
                          method: 'PATCH',
                          body: JSON.stringify({
                            avatarKey: avatar.key,
                            profilePhotoFileId: null,
                          }),
                        });
                        setAvatarKey(avatar.key);
                        setHasCustomPhoto(false);
                        setMessage(`"${avatar.label}" avatar saved.`);
                      }}
                      className={`group flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition ${
                        active
                          ? 'border-[var(--cms-primary)] bg-[var(--cms-tint)] ring-2 ring-[var(--cms-primary)]/20'
                          : 'hover:bg-slate-50'
                      }`}
                      style={
                        active ? undefined : { borderColor: 'var(--cms-border)' }
                      }
                    >
                      <img
                        src={`/avatars/${avatar.key}.svg`}
                        alt={avatar.label}
                        className="h-14 w-14 rounded-full"
                      />
                      <span className="text-xs font-medium">{avatar.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="rounded-2xl border bg-slate-50/70 p-5 md:col-span-5"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <p className="text-sm font-semibold">
                Or upload a custom photo (JPG, PNG, WEBP)
              </p>
              <p
                className="mt-1 text-xs leading-relaxed"
                style={{ color: 'var(--cms-muted)' }}
              >
                Your uploaded photo is served only to authorized viewers per
                admin directory visibility policies.
              </p>
              <label
                htmlFor="profile-photo-upload"
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border bg-white px-4 py-2 text-xs font-semibold shadow-sm transition hover:bg-slate-50"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                <span>Choose Image File</span>
                <input
                  id="profile-photo-upload"
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    setError('');
                    try {
                      const token = getToken();
                      const body = new FormData();
                      body.append('file', file);
                      const response = await fetch(`${API_URL}/me/uploads`, {
                        method: 'POST',
                        headers: token
                          ? { Authorization: `Bearer ${token}` }
                          : undefined,
                        body,
                      });
                      const data = await response.json();
                      if (!response.ok) {
                        throw new Error(data.message || 'Upload failed');
                      }
                      await api('/me/avatar', {
                        method: 'PATCH',
                        body: JSON.stringify({
                          profilePhotoFileId: data.id,
                          avatarKey: null,
                        }),
                      });
                      setAvatarKey(null);
                      setHasCustomPhoto(true);
                      setMessage('Custom profile photo uploaded.');
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : 'Upload failed',
                      );
                    }
                  }}
                />
              </label>
              {hasCustomPhoto ? (
                <p className="mt-2.5 text-xs font-semibold text-emerald-700">
                  ✓ Custom profile photo active
                </p>
              ) : null}
            </div>
          </div>

          <ProfileDescriptionsEditor activeRole={activeRole} />
          <ProfileGalleryManager activeRole={activeRole} />

          <div
            className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t pt-5"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <button
              type="button"
              onClick={() => {
                setError('');
                setMessage('');
                setActiveTab('address');
              }}
              className="px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              style={{
                backgroundColor: 'var(--cms-primary)',
                borderRadius: 'var(--cms-btn-radius)',
              }}
            >
              Continue to Location & Address →
            </button>
          </div>
        </section>
      ) : null}

      {/* TAB 2: Location & Address */}
      {!loading && activeTab === 'address' ? (
        <section
          role="tabpanel"
          className="mt-6 rounded-3xl border bg-white p-6 shadow-sm sm:p-8"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <div className="mb-5">
            <p
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: 'var(--cms-primary)' }}
            >
              Step 2 of 4 · Location & Address (Required)
            </p>
            <h2 className="cms-heading mt-1 text-xl font-bold sm:text-2xl">
              Where are you based?
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--cms-muted)' }}>
              Patients and partners search by country, state, district, and
              city. Street line 1 is never shown on public guest summary cards.
            </p>
          </div>

          <AddressFields value={address} lockCountry onChange={setAddress} />

          <div
            className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('identity')}
              className="rounded-full border px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-50"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              ← Previous: Identity & Photo
            </button>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAddress(false)}
                className="rounded-full border px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-50 disabled:opacity-50"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                Save Address
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAddress(true)}
                className="px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--cms-primary)',
                  borderRadius: 'var(--cms-btn-radius)',
                }}
              >
                {saving
                  ? 'Saving address…'
                  : 'Save Address & Continue to Role Profile →'}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* TAB 3: Multi-Step Role Profile Wizard */}
      {!loading && activeTab === 'role' && current ? (
        <form
          onSubmit={handleFinalProfileSubmit}
          role="tabpanel"
          className="mt-6 rounded-3xl border bg-white p-6 shadow-sm sm:p-8"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--cms-primary)' }}
              >
                Step 3 of 4 · {activeRole.replaceAll('_', ' ')} Multi-Step Form
              </p>
              <h2 className="cms-heading mt-1 text-xl font-bold sm:text-2xl">
                {showAllCategories
                  ? `All ${activeRole.replaceAll('_', ' ')} Sections`
                  : activeCategory?.label || 'Role Details'}
              </h2>
              <p
                className="mt-1 text-sm"
                style={{ color: 'var(--cms-muted)' }}
              >
                {showAllCategories
                  ? 'Reviewing every section on one screen.'
                  : `Section ${roleCategoryStep + 1} of ${Math.max(
                      visibleCategories.length,
                      1,
                    )} — fields marked * are required for 100% completion.`}
              </p>
            </div>

            {visibleCategories.length > 1 ? (
              <button
                type="button"
                onClick={() => setShowAllCategories((prev) => !prev)}
                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition hover:bg-slate-50"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                {showAllCategories
                  ? 'Switch to Step-by-Step View'
                  : 'Review All Sections Together'}
              </button>
            ) : null}
          </div>

          {!addressReady ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <span>
                Your Location & Address in Step 2 must be completed before
                saving role profile details.
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('address')}
                className="rounded-full bg-amber-900 px-4 py-1.5 text-xs font-semibold text-white"
              >
                Complete Step 2 Address →
              </button>
            </div>
          ) : null}

          {/* Category Sub-Stepper Pills */}
          {!showAllCategories && visibleCategories.length > 1 ? (
            <div className="mt-5 flex flex-wrap gap-2 border-b pb-5" style={{ borderColor: 'var(--cms-border)' }}>
              {visibleCategories.map((cat, idx) => {
                const isSelected = idx === roleCategoryStep;
                const reqFields = cat.fields.filter((f) => f.required);
                const filledReq = reqFields.filter((f) =>
                  isFieldFilled(f, values[f.fieldKey]),
                );
                const catComplete =
                  reqFields.length > 0
                    ? filledReq.length === reqFields.length
                    : cat.fields.some((f) =>
                        isFieldFilled(f, values[f.fieldKey]),
                      );
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setRoleCategoryStep(idx);
                      setError('');
                    }}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      isSelected
                        ? 'border-[var(--cms-primary)] bg-[var(--cms-tint)] text-[var(--cms-primary-dark)]'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                    style={
                      isSelected
                        ? undefined
                        : { borderColor: 'var(--cms-border)' }
                    }
                  >
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                        isSelected
                          ? 'bg-[var(--cms-primary)] text-white'
                          : catComplete
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {catComplete && !isSelected ? '✓' : idx + 1}
                    </span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="mt-6">
            <DynamicFields
              categories={
                showAllCategories
                  ? visibleCategories
                  : activeCategory
                    ? [activeCategory]
                    : []
              }
              values={values}
              hiddenFieldKeys={ADDRESS_FIELD_KEYS}
              onChange={(fieldKey, value) =>
                setValues((currentValues) => ({
                  ...currentValues,
                  [fieldKey]: value,
                }))
              }
              onUpload={async (fieldKey, file) => {
                try {
                  await upload(fieldKey, file);
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : 'Upload failed',
                  );
                }
              }}
            />
          </div>

          {/* Multi-Step Navigation Footer */}
          <div
            className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <button
              type="button"
              onClick={() => {
                setError('');
                if (!showAllCategories && roleCategoryStep > 0) {
                  setRoleCategoryStep((prev) => prev - 1);
                } else {
                  setActiveTab('address');
                }
              }}
              className="rounded-full border px-5 py-2.5 text-sm font-semibold transition hover:bg-slate-50"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              {!showAllCategories && roleCategoryStep > 0
                ? '← Previous Section'
                : '← Previous: Location & Address'}
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveDraft()}
                className="rounded-full border px-4 py-2.5 text-sm font-semibold transition hover:bg-slate-50 disabled:opacity-50"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                Save Draft
              </button>

              {showAllCategories ? (
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--cms-primary)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                >
                  {saving ? 'Saving profile…' : 'Complete & Save Profile ✓'}
                </button>
              ) : roleCategoryStep < visibleCategories.length - 1 ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleNextRoleStep()}
                  className="px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--cms-primary)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                >
                  {saving ? 'Saving…' : 'Save & Next Section →'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleNextRoleStep()}
                  className="px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--cms-primary)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                >
                  {saving
                    ? 'Completing profile…'
                    : 'Complete Profile & Review Privacy →'}
                </button>
              )}
            </div>
          </div>
        </form>
      ) : null}

      {/* TAB 4: Privacy & Account */}
      {!loading && activeTab === 'privacy' ? (
        <section role="tabpanel" className="mt-6">
          <div
            className="mb-4 rounded-3xl border bg-white p-6 shadow-sm sm:p-8"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--cms-primary)' }}
                >
                  Step 4 of 4 · Privacy & Account Controls
                </p>
                <h2 className="cms-heading mt-1 text-xl font-bold sm:text-2xl">
                  Control your contact visibility & account
                </h2>
                <p
                  className="mt-1 text-sm"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  Choose whether logged-in community members see your mobile
                  number masked, hidden, or visible, and manage direct enquiry
                  preferences.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('role')}
                className="rounded-full border px-4 py-2 text-xs font-semibold transition hover:bg-slate-50"
                style={{ borderColor: 'var(--cms-border)' }}
              >
                ← Back to Role Profile
              </button>
            </div>
          </div>

          <ProfilePrivacyAndDeletion userId={userId || undefined} />
        </section>
      ) : null}
    </main>
  );
}
