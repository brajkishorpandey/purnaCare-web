import { api } from '@/lib/api';

export type DetectedLocation = {
  source: string;
  country: { id: number; iso2: string; name: string; phoneCode: string } | null;
  state: { id: number; name: string | null } | null;
  district: { id: number; name: string | null } | null;
  city: { id: number; name: string } | null;
};

export async function detectCurrentLocation() {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const coords = await readBrowserCoords();
  const params = new URLSearchParams();
  if (coords) {
    params.set('latitude', String(coords.latitude));
    params.set('longitude', String(coords.longitude));
  }
  if (timezone) params.set('timezone', timezone);
  const detected = await api<DetectedLocation>(`/locations/detect?${params.toString()}`);
  return { detected, coords };
}

function readBrowserCoords() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise<{ latitude: number; longitude: number } | null>((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 },
    );
  });
}
