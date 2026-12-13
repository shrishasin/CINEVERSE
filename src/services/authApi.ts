import { GENRE_ID_TO_NAME } from '@/data/discoveryCatalog';
import type { UserBackendPreferences, UserProfile } from '@/types/cineverse';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

interface ApiUserPayload {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar: string | null;
  avatarInitials: string;
  bio: string;
  role: 'USER' | 'ADMIN';
  joinedAt: string;
  preferences: UserBackendPreferences;
}

interface AuthSessionApiResponse {
  success: boolean;
  data?: {
    user: ApiUserPayload;
    accessToken?: string;
  };
  error?: {
    code?: string;
    message?: string;
  };
  message?: string;
}

export interface AuthSessionResult {
  user: UserProfile;
  accessToken: string;
}

// Keep access JWT exclusively in memory (never in localStorage or sessionStorage)
let inMemoryAccessToken: string | null = null;
let inflightRefreshPromise: Promise<AuthSessionResult | null> | null = null;

export function getInMemoryAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function clearInMemoryAccessToken(): void {
  inMemoryAccessToken = null;
}

function mapApiUserToProfile(apiUser: ApiUserPayload): UserProfile {
  const genreNames = (apiUser.preferences?.preferredGenres ?? [])
    .map((id) => GENRE_ID_TO_NAME[id])
    .filter((name): name is string => Boolean(name));

  return {
    id: apiUser.id,
    name: apiUser.name,
    username: apiUser.username,
    email: apiUser.email,
    avatar: apiUser.avatar,
    avatarInitials: apiUser.avatarInitials || 'CV',
    bio: apiUser.bio,
    role: apiUser.role,
    joinedAt: apiUser.joinedAt,
    favoriteGenres: genreNames,
    preferences: apiUser.preferences,
  };
}

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function parseErrorPayload(
  response: Response,
  fallback: string
): Promise<{ code: string; message: string }> {
  try {
    const body = (await response.json()) as AuthSessionApiResponse;
    return {
      code: body.error?.code || `HTTP_${response.status}`,
      message: body.error?.message || body.message || fallback,
    };
  } catch {
    return { code: `HTTP_${response.status}`, message: fallback };
  }
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  const parsed = await parseErrorPayload(response, fallback);
  return parsed.message;
}

export async function refreshAuthSession(): Promise<AuthSessionResult | null> {
  if (inflightRefreshPromise) {
    return inflightRefreshPromise;
  }

  inflightRefreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        inMemoryAccessToken = null;
        return null;
      }

      const body = (await response.json()) as AuthSessionApiResponse;
      if (!body.success || !body.data?.user || !body.data.accessToken) {
        inMemoryAccessToken = null;
        return null;
      }

      inMemoryAccessToken = body.data.accessToken;
      return {
        user: mapApiUserToProfile(body.data.user),
        accessToken: body.data.accessToken,
      };
    } catch {
      inMemoryAccessToken = null;
      return null;
    } finally {
      inflightRefreshPromise = null;
    }
  })();

  return inflightRefreshPromise;
}

async function fetchWithAuth(path: string, init: RequestInit = {}): Promise<Response> {
  if (!inMemoryAccessToken) {
    await refreshAuthSession();
  }

  const execute = (token: string | null) => {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });
  };

  let response = await execute(inMemoryAccessToken);
  if (response.status === 401) {
    const refreshed = await refreshAuthSession();
    if (refreshed?.accessToken) {
      response = await execute(refreshed.accessToken);
    }
  }
  return response;
}

export async function authorizedJsonFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetchWithAuth(path, init);
  if (!response.ok) {
    const { code, message } = await parseErrorPayload(response, 'Request failed.');
    throw new ApiClientError(response.status, code, message);
  }
  const body = (await response.json()) as { success: boolean; data: T };
  return body.data;
}

export async function publicJsonFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const execute = (token: string | null) => {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });
  };

  let response = await execute(inMemoryAccessToken);
  // If user had an expired in-memory token, silently try refreshing once; guests proceed unauthenticated
  if (response.status === 401 && inMemoryAccessToken) {
    const refreshed = await refreshAuthSession();
    response = await execute(refreshed?.accessToken ?? null);
  }

  if (!response.ok) {
    const { code, message } = await parseErrorPayload(response, 'Request failed.');
    throw new ApiClientError(response.status, code, message);
  }
  const body = (await response.json()) as { success: boolean; data: T };
  return body.data;
}

export async function registerWithApi(payload: {
  name: string;
  username: string;
  email: string;
  password: string;
}): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string }> {
  try {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(response, 'Registration failed. Please check your inputs.'),
      };
    }

    const body = (await response.json()) as AuthSessionApiResponse;
    if (!body.success || !body.data?.user || !body.data.accessToken) {
      return { ok: false, error: 'Unexpected registration response from server.' };
    }

    inMemoryAccessToken = body.data.accessToken;
    return { ok: true, user: mapApiUserToProfile(body.data.user) };
  } catch {
    return { ok: false, error: 'Unable to reach CINEVERSE authentication server.' };
  }
}

export async function loginWithApi(
  email: string,
  password: string
): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string }> {
  try {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(response, 'Invalid email or password.'),
      };
    }

    const body = (await response.json()) as AuthSessionApiResponse;
    if (!body.success || !body.data?.user || !body.data.accessToken) {
      return { ok: false, error: 'Unexpected login response from server.' };
    }

    inMemoryAccessToken = body.data.accessToken;
    return { ok: true, user: mapApiUserToProfile(body.data.user) };
  } catch {
    return { ok: false, error: 'Unable to reach CINEVERSE authentication server.' };
  }
}

export async function logoutFromApi(): Promise<void> {
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
  } catch {
    // Clear in-memory session regardless of network failure
  } finally {
    inMemoryAccessToken = null;
  }
}

export async function fetchCurrentUserFromApi(): Promise<UserProfile | null> {
  try {
    const response = await fetchWithAuth('/auth/me', { method: 'GET' });
    if (!response.ok) return null;
    const body = (await response.json()) as AuthSessionApiResponse;
    if (!body.success || !body.data?.user) return null;
    return mapApiUserToProfile(body.data.user);
  } catch {
    return null;
  }
}

export async function updateProfileWithApi(updates: {
  name?: string;
  username?: string;
  avatar?: string | null;
  bio?: string;
}): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string }> {
  try {
    const response = await fetchWithAuth('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(response, 'Could not update profile.'),
      };
    }

    const body = (await response.json()) as AuthSessionApiResponse;
    if (!body.success || !body.data?.user) {
      return { ok: false, error: 'Unexpected profile response from server.' };
    }

    return { ok: true, user: mapApiUserToProfile(body.data.user) };
  } catch {
    return { ok: false, error: 'Unable to reach CINEVERSE server.' };
  }
}

export async function updatePreferencesWithApi(updates: {
  preferredGenres?: number[];
  preferredLanguages?: string[];
  preferredDecades?: string[];
  preferredMediaType?: 'all' | 'movie' | 'tv';
  preferredRegion?: string;
  minimumRating?: number;
}): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string }> {
  try {
    const response = await fetchWithAuth('/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(response, 'Could not save preferences.'),
      };
    }

    const body = (await response.json()) as AuthSessionApiResponse;
    if (!body.success || !body.data?.user) {
      return { ok: false, error: 'Unexpected preferences response from server.' };
    }

    return { ok: true, user: mapApiUserToProfile(body.data.user) };
  } catch {
    return { ok: false, error: 'Unable to reach CINEVERSE server.' };
  }
}
