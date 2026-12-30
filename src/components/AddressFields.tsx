'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { detectCurrentLocation } from '@/lib/location';
import { SearchableSelect } from '@/components/SearchableSelect';

export type AddressValue = {
  countryCode: string;
  stateId: string;
  stateName: string;
  districtId: string;
  districtName: string;
  cityId: string;
  cityName: string;
  addressLine1: string;
  addressLine2: string;
  postalCode: string;
  latitude?: number | null;
  longitude?: number | null;
};

type Country = {
  iso2: string;
  name: string;
  phoneCode: string;
  flag?: string | null;
};
type Named = { id: number; name: string };

type Props = {
  value: AddressValue;
  lockCountry?: boolean;
  onChange: (value: AddressValue) => void;
};

export const emptyAddress = (countryCode = ''): AddressValue => ({
  countryCode,
  stateId: '',
  stateName: '',
  districtId: '',
  districtName: '',
  cityId: '',
  cityName: '',
  addressLine1: '',
  addressLine2: '',
  postalCode: '',
});

export function AddressFields({ value, lockCountry, onChange }: Props) {
  const [countries, setCountries] = useState<Country[]>([]);
  const [states, setStates] = useState<Named[]>([]);
  const [districts, setDistricts] = useState<Named[]>([]);
  const [cities, setCities] = useState<Named[]>([]);
  const [hint, setHint] = useState('');

  useEffect(() => {
    api<{ countries: Country[] }>('/locations/countries')
      .then((data) => setCountries(data.countries))
      .catch(() => setCountries([]));
  }, []);

  useEffect(() => {
    if (!value.countryCode) {
      setStates([]);
      return;
    }
    api<{ states: Named[] }>(`/locations/countries/${value.countryCode}/states`)
      .then((data) => setStates(data.states))
      .catch(() => setStates([]));
  }, [value.countryCode]);

  useEffect(() => {
    if (!value.stateId || value.stateId === 'OTHER') {
      setDistricts([]);
      return;
    }
    api<{ districts: Named[] }>(`/locations/states/${value.stateId}/districts`)
      .then((data) => setDistricts(data.districts))
      .catch(() => setDistricts([]));
  }, [value.stateId]);

  useEffect(() => {
    async function loadCities() {
      if (value.districtId && value.districtId !== 'OTHER') {
        const data = await api<{ cities: Named[] }>(
          `/locations/districts/${value.districtId}/cities?limit=500`,
        );
        if (data.cities.length > 0) {
          setCities(data.cities);
          return;
        }
      }
      if (value.stateId && value.stateId !== 'OTHER') {
        const data = await api<{ cities: Named[] }>(
          `/locations/states/${value.stateId}/cities?limit=500`,
        );
        setCities(data.cities);
        return;
      }
      setCities([]);
    }
    loadCities().catch(() => setCities([]));
  }, [value.districtId, value.stateId]);

  async function searchCities(query: string) {
    if (!query.trim()) return;
    const path =
      value.districtId && value.districtId !== 'OTHER'
        ? `/locations/districts/${value.districtId}/cities?limit=100&q=${encodeURIComponent(query)}`
        : value.stateId && value.stateId !== 'OTHER'
          ? `/locations/states/${value.stateId}/cities?limit=100&q=${encodeURIComponent(query)}`
          : '';
    if (!path) return;
    const data = await api<{ cities: Named[] }>(path);
    setCities(data.cities);
  }

  async function detectMyLocation() {
    setHint('Detecting your location…');
    try {
      const { detected, coords } = await detectCurrentLocation();
      if (!detected.country) {
        setHint('Location was not detected. Please select country, state, district, and city.');
        return;
      }
      if (lockCountry && value.countryCode && detected.country.iso2 !== value.countryCode) {
        setHint(
          `Your signup country is ${value.countryCode}. Select state, district, and city if they do not match your current location.`,
        );
        return;
      }
      onChange({
        ...value,
        countryCode: lockCountry ? value.countryCode || detected.country.iso2 : detected.country.iso2,
        stateId: detected.state ? String(detected.state.id) : '',
        stateName: detected.state?.name ?? '',
        districtId: detected.district ? String(detected.district.id) : '',
        districtName: detected.district?.name ?? '',
        cityId: detected.city ? String(detected.city.id) : '',
        cityName: detected.city?.name ?? '',
        latitude: coords?.latitude ?? value.latitude,
        longitude: coords?.longitude ?? value.longitude,
      });
      setHint(
        detected.city
          ? `Filled from your location: ${detected.city.name}`
          : `Country filled from your region: ${detected.country.name}`,
      );
    } catch {
      setHint('Unable to detect location. Please select the address fields.');
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--line)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg">Complete address</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Search and select country, state, district, and city. Choose Other if a value is missing.
          </p>
        </div>
        <button type="button" className="rounded-full border px-4 py-2 text-sm" onClick={() => void detectMyLocation()}>
          Use my location
        </button>
      </div>
      {hint ? <p className="mt-3 text-sm text-[var(--brand-dark)]">{hint}</p> : null}
      <div className="mt-4 grid gap-4">
        <SearchableSelect
          label="Country"
          required
          disabled={lockCountry}
          value={value.countryCode}
          options={countries.map((country) => ({
            value: country.iso2,
            label: `${country.name} (${country.iso2}) +${country.phoneCode}`,
            iconUrl:
              country.flag || `/images/flags/${country.iso2.toLowerCase()}.svg`,
          }))}
          onChange={(countryCode) =>
            onChange({
              ...emptyAddress(countryCode),
              addressLine1: value.addressLine1,
              addressLine2: value.addressLine2,
              postalCode: value.postalCode,
            })
          }
        />
        <SearchableSelect
          label="State / Province"
          required
          allowOther
          disabled={!value.countryCode}
          value={value.stateId || (value.stateName ? 'OTHER' : '')}
          options={states.map((state) => ({ value: String(state.id), label: state.name }))}
          onChange={(stateId) =>
            onChange({
              ...value,
              stateId: stateId === 'OTHER' ? 'OTHER' : stateId,
              stateName: stateId === 'OTHER' ? '' : states.find((state) => String(state.id) === stateId)?.name ?? '',
              districtId: '',
              districtName: '',
              cityId: '',
              cityName: '',
            })
          }
        />
        {value.stateId === 'OTHER' ? (
          <label className="block text-sm">
            Enter state / province *
            <input
              required
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={value.stateName}
              onChange={(event) => onChange({ ...value, stateName: event.target.value })}
            />
          </label>
        ) : null}
        <SearchableSelect
          label="District"
          allowOther
          disabled={!value.stateId}
          value={value.districtId || (value.districtName ? 'OTHER' : '')}
          options={districts.map((district) => ({
            value: String(district.id),
            label: district.name,
          }))}
          onChange={(districtId) =>
            onChange({
              ...value,
              districtId: districtId === 'OTHER' ? 'OTHER' : districtId,
              districtName:
                districtId === 'OTHER'
                  ? ''
                  : districts.find((district) => String(district.id) === districtId)?.name ?? '',
              cityId: '',
              cityName: '',
            })
          }
        />
        {value.districtId === 'OTHER' ? (
          <label className="block text-sm">
            Enter district
            <input
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={value.districtName}
              onChange={(event) => onChange({ ...value, districtName: event.target.value })}
            />
          </label>
        ) : null}
        <SearchableSelect
          label="City"
          required
          allowOther
          disabled={!value.stateId}
          value={value.cityId || (value.cityName ? 'OTHER' : '')}
          options={cities.map((city) => ({ value: String(city.id), label: city.name }))}
          onSearch={(query) => void searchCities(query)}
          onChange={(cityId) =>
            onChange({
              ...value,
              cityId: cityId === 'OTHER' ? 'OTHER' : cityId,
              cityName:
                cityId === 'OTHER' ? '' : cities.find((city) => String(city.id) === cityId)?.name ?? '',
            })
          }
        />
        {value.cityId === 'OTHER' ? (
          <label className="block text-sm">
            Enter city *
            <input
              required
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={value.cityName}
              onChange={(event) => onChange({ ...value, cityName: event.target.value })}
            />
          </label>
        ) : null}
        <label className="block text-sm">
          Address line 1 *
          <input
            required
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={value.addressLine1}
            onChange={(event) => onChange({ ...value, addressLine1: event.target.value })}
          />
        </label>
        <label className="block text-sm">
          Address line 2
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={value.addressLine2}
            onChange={(event) => onChange({ ...value, addressLine2: event.target.value })}
          />
        </label>
        <label className="block text-sm">
          ZIP / postal code *
          <input
            required
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={value.postalCode}
            onChange={(event) => onChange({ ...value, postalCode: event.target.value })}
          />
        </label>
      </div>
    </section>
  );
}

export function addressIsComplete(value: AddressValue) {
  const stateOk = value.stateId && value.stateId !== 'OTHER' ? true : Boolean(value.stateName.trim());
  const cityOk = value.cityId && value.cityId !== 'OTHER' ? true : Boolean(value.cityName.trim());
  return Boolean(
    value.countryCode &&
      stateOk &&
      cityOk &&
      value.addressLine1.trim() &&
      value.postalCode.trim(),
  );
}

export function toAddressPayload(value: AddressValue) {
  return {
    countryCode: value.countryCode,
    stateId: value.stateId && value.stateId !== 'OTHER' ? Number(value.stateId) : null,
    stateName: value.stateName || null,
    districtId: value.districtId && value.districtId !== 'OTHER' ? Number(value.districtId) : null,
    districtName: value.districtName || null,
    cityId: value.cityId && value.cityId !== 'OTHER' ? Number(value.cityId) : null,
    cityName: value.cityName || null,
    addressLine1: value.addressLine1,
    addressLine2: value.addressLine2 || null,
    postalCode: value.postalCode,
    latitude: value.latitude ?? null,
    longitude: value.longitude ?? null,
  };
}
