const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  roles: string[];
  activeRole: string | null;
  currentPlan: { code: string; name: string; expiresAt: string | null } | null;
  profiles?: Array<{ role: string; status: string; completenessPct: number }>;
  avatarKey?: string | null;
  profilePhotoFileId?: string | null;
};

export function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('pc_access');
}

export function setSession(accessToken: string, refreshToken: string) {
  localStorage.setItem('pc_access', accessToken);
  localStorage.setItem('pc_refresh', refreshToken);
}

export function clearSession() {
  localStorage.removeItem('pc_access');
  localStorage.removeItem('pc_refresh');
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data as T;
}
