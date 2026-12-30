'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { DynamicFields } from '@/components/DynamicFields';
import {
  AddressFields,
  AddressValue,
  addressIsComplete,
  emptyAddress,
  toAddressPayload,
} from '@/components/AddressFields';
import { api, getToken } from '@/lib/api';
import { detectCurrentLocation } from '@/lib/location';
import { ProfileValues, RoleForm } from '@/lib/forms';

const ADDRESS_FIELD_KEYS = ['city', 'address', 'region', 'postal_code'];

type ProfilePayload = {
  role: string;
  status: string;
  completenessPct: number;
  values: ProfileValues;
  form: RoleForm;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function ProfilePage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<ProfilePayload[]>([]);
  const [activeRole, setActiveRole] = useState('');
  const [values, setValues] = useState<ProfileValues>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [avatars, setAvatars] = useState<Array<{ key: string; label: string }>>([]);
  const [avatarKey, setAvatarKey] = useState<string | null>(null);
  const [address, setAddress] = useState<AddressValue>(emptyAddress());

  async function load() {
    const [data, me, avatarData, savedAddress] = await Promise.all([
      api<{ profiles: ProfilePayload[] }>('/me/profiles'),
      api<{ avatarKey?: string | null; countryCode: string }>('/me'),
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
    setAvatarKey(me.avatarKey ?? null);
    setAvatars(avatarData.avatars);
    const first = data.profiles[0];
    if (first) {
      setActiveRole(first.role);
      setValues(first.values);
    }

    const nextAddress: AddressValue = {
      countryCode: savedAddress.countryCode || me.countryCode,
      stateId: savedAddress.stateId ? String(savedAddress.stateId) : savedAddress.stateName ? 'OTHER' : '',
      stateName: savedAddress.stateName ?? '',
      districtId: savedAddress.districtId
        ? String(savedAddress.districtId)
        : savedAddress.districtName
          ? 'OTHER'
          : '',
      districtName: savedAddress.districtName ?? '',
      cityId: savedAddress.cityId ? String(savedAddress.cityId) : savedAddress.cityName ? 'OTHER' : '',
      cityName: savedAddress.cityName ?? '',
      addressLine1: savedAddress.addressLine1 ?? '',
      addressLine2: savedAddress.addressLine2 ?? '',
      postalCode: savedAddress.postalCode ?? '',
    };

    if (!savedAddress.stateId && !savedAddress.cityId) {
      try {
        const { detected, coords } = await detectCurrentLocation();
        if (detected.country?.iso2 === nextAddress.countryCode) {
          nextAddress.stateId = detected.state ? String(detected.state.id) : nextAddress.stateId;
          nextAddress.stateName = detected.state?.name ?? nextAddress.stateName;
          nextAddress.districtId = detected.district
            ? String(detected.district.id)
            : nextAddress.districtId;
          nextAddress.districtName = detected.district?.name ?? nextAddress.districtName;
          nextAddress.cityId = detected.city ? String(detected.city.id) : nextAddress.cityId;
          nextAddress.cityName = detected.city?.name ?? nextAddress.cityName;
          nextAddress.latitude = coords?.latitude ?? null;
          nextAddress.longitude = coords?.longitude ?? null;
        }
      } catch {
        // Users can still select state, district, and city manually.
      }
    }
    setAddress(nextAddress);
  }

  useEffect(() => {
    load().catch(() => router.push('/auth/login'));
  }, [router]);

  const current = profiles.find((profile) => profile.role === activeRole);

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
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      if (!addressIsComplete(address)) {
        throw new Error('Complete country, state, city, address line 1, and ZIP / postal code.');
      }
      await api('/me/address', {
        method: 'PUT',
        body: JSON.stringify(toAddressPayload(address)),
      });
      const saved = await api<ProfilePayload>(`/me/profiles/${activeRole}`, {
        method: 'PUT',
        body: JSON.stringify({ values }),
      });
      setMessage(`Saved. Profile completeness: ${saved.completenessPct}%`);
      await load();
      setActiveRole(saved.role);
      setValues(saved.values);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile');
    }
  }

  return (
    <main>
      <SiteHeader />
      <section className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl">Complete your role profile</h1>
        <p className="mt-2 text-[var(--muted)]">
          Fields and labels come from admin settings for each role and category.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {profiles.map((profile) => (
            <button
              key={profile.role}
              className={`rounded-full px-4 py-2 text-sm ${
                profile.role === activeRole ? 'bg-[var(--brand)] text-white' : 'border'
              }`}
              onClick={() => {
                setActiveRole(profile.role);
                setValues(profile.values);
                setMessage('');
              }}
            >
              {profile.role.replaceAll('_', ' ')} · {profile.completenessPct}%
            </button>
          ))}
        </div>
        <section className="mt-6 rounded-2xl border border-[var(--line)] p-4">
          <h2 className="text-lg">Profile picture (optional)</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Upload a photo or choose an avatar. You can skip this.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {avatars.map((avatar) => (
              <button
                key={avatar.key}
                type="button"
                className={`rounded-full border p-1 ${avatarKey === avatar.key ? 'border-[var(--brand)]' : ''}`}
                onClick={async () => {
                  await api('/me/avatar', {
                    method: 'PATCH',
                    body: JSON.stringify({ avatarKey: avatar.key, profilePhotoFileId: null }),
                  });
                  setAvatarKey(avatar.key);
                  setMessage('Avatar saved.');
                }}
              >
                <img src={`/avatars/${avatar.key}.svg`} alt={avatar.label} className="h-14 w-14" />
              </button>
            ))}
          </div>
          <input
            className="mt-4"
            type="file"
            accept="image/*"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              try {
                const token = getToken();
                const body = new FormData();
                body.append('file', file);
                const response = await fetch(`${API_URL}/me/uploads`, {
                  method: 'POST',
                  headers: token ? { Authorization: `Bearer ${token}` } : undefined,
                  body,
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || 'Upload failed');
                await api('/me/avatar', {
                  method: 'PATCH',
                  body: JSON.stringify({ profilePhotoFileId: data.id, avatarKey: null }),
                });
                setAvatarKey(null);
                setMessage('Profile photo uploaded.');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Upload failed');
              }
            }}
          />
        </section>
        {current ? (
          <form onSubmit={onSubmit} className="mt-6 space-y-6">
            <AddressFields value={address} lockCountry onChange={setAddress} />
            <DynamicFields
              categories={current.form.categories}
              values={values}
              hiddenFieldKeys={ADDRESS_FIELD_KEYS}
              onChange={(fieldKey, value) =>
                setValues((currentValues) => ({ ...currentValues, [fieldKey]: value }))
              }
              onUpload={async (fieldKey, file) => {
                try {
                  await upload(fieldKey, file);
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Upload failed');
                }
              }}
            />
            {error ? <p className="text-sm text-red-700">{error}</p> : null}
            {message ? <p className="text-sm text-[var(--brand-dark)]">{message}</p> : null}
            <button className="rounded-full bg-[var(--brand)] px-6 py-3 text-white">Save profile</button>
          </form>
        ) : (
          <p className="mt-6">Loading profile fields…</p>
        )}
      </section>
    </main>
  );
}
