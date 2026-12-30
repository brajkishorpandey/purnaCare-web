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
  isVerifiedBadge?: boolean;
};

export function getToken() {
  if (typeof window === 'undefined') return null;
  return (
    localStorage.getItem('pc_access') || sessionStorage.getItem('pc_access')
  );
}

export function getRefreshToken() {
  if (typeof window === 'undefined') return null;
  return (
    localStorage.getItem('pc_refresh') || sessionStorage.getItem('pc_refresh')
  );
}

export function isRememberedSession(): boolean {
  if (typeof window === 'undefined') return true;
  if (localStorage.getItem('pc_remember') === '1') return true;
  if (localStorage.getItem('pc_refresh')) return true;
  if (sessionStorage.getItem('pc_refresh')) return false;
  return true;
}

export function setSession(
  accessToken: string,
  refreshToken: string,
  rememberMe = true,
) {
  if (typeof window === 'undefined') return;
  if (rememberMe) {
    localStorage.setItem('pc_access', accessToken);
    localStorage.setItem('pc_refresh', refreshToken);
    localStorage.setItem('pc_remember', '1');
    sessionStorage.removeItem('pc_access');
    sessionStorage.removeItem('pc_refresh');
  } else {
    sessionStorage.setItem('pc_access', accessToken);
    sessionStorage.setItem('pc_refresh', refreshToken);
    localStorage.removeItem('pc_access');
    localStorage.removeItem('pc_refresh');
    localStorage.removeItem('pc_remember');
  }
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('pc_access');
  localStorage.removeItem('pc_refresh');
  localStorage.removeItem('pc_remember');
  sessionStorage.removeItem('pc_access');
  sessionStorage.removeItem('pc_refresh');
}

export function getRememberedEmail(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('pc_saved_email') || '';
}

export function setRememberedEmail(email: string | null) {
  if (typeof window === 'undefined') return;
  if (email && email.trim()) {
    localStorage.setItem('pc_saved_email', email.trim().toLowerCase());
  } else {
    localStorage.removeItem('pc_saved_email');
  }
}

let refreshInFlight: Promise<string | null> | null = null;

async function tryRefreshSession(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  const remembered = isRememberedSession();
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) {
          clearSession();
          return null;
        }
        const json = (await res.json()) as {
          accessToken?: string;
          refreshToken?: string;
          rememberMe?: boolean;
        };
        if (json.accessToken && json.refreshToken) {
          setSession(
            json.accessToken,
            json.refreshToken,
            json.rememberMe ?? remembered,
          );
          return json.accessToken;
        }
        clearSession();
        return null;
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

const CLIENT_LOCALES = new Set([
  'en',
  'cn',
  'fr',
  'de',
  'es',
  'nl',
  'ar',
  'hi',
  'sv',
]);

export function getActiveClientLocale(): string {
  if (typeof window === 'undefined') return 'en';
  const seg = (window.location.pathname.split('/')[1] || '').toLowerCase();
  if (CLIENT_LOCALES.has(seg)) return seg;
  const cookieMatch = document.cookie.match(/(?:^|;\s*)pc_locale=([a-z]{2})/i);
  if (cookieMatch && CLIENT_LOCALES.has(cookieMatch[1].toLowerCase())) {
    return cookieMatch[1].toLowerCase();
  }
  return 'en';
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;
  const activeLocale = getActiveClientLocale();
  const buildHeaders = (token: string | null) => {
    const h = new Headers(options.headers);
    if (!isFormData && !h.has('Content-Type')) {
      h.set('Content-Type', 'application/json');
    }
    if (!h.has('x-pc-locale')) {
      h.set('x-pc-locale', activeLocale);
    }
    if (token) h.set('Authorization', `Bearer ${token}`);
    return h;
  };

  let response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: buildHeaders(getToken()),
  });

  if (
    response.status === 401 &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/refresh') &&
    !path.startsWith('/auth/forgot-password') &&
    !path.startsWith('/auth/reset-password') &&
    getRefreshToken()
  ) {
    const nextToken = await tryRefreshSession();
    if (nextToken) {
      response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: buildHeaders(nextToken),
      });
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data as T;
}
