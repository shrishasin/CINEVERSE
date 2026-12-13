import { env } from '../config/env.js';
import { TtlCache } from '../utils/cache.js';
import { ApiError } from '../utils/errors.js';
import type { TmdbGenre } from '../types/tmdb.js';

const CACHE_TTL = {
  short: 5 * 60 * 1000, // 5 min for trending, search, discover
  medium: 15 * 60 * 1000, // 15 min for detail pages
  long: 24 * 60 * 60 * 1000, // 24 hours for genre lists
};

const cache = new TtlCache(600);

type QueryParamValue = string | number | boolean | undefined;

function buildSanitizedCacheKey(path: string, params?: Record<string, QueryParamValue>): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${env.tmdbBaseUrl}${cleanPath}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function buildOutboundRequest(sanitizedUrl: string): {
  requestUrl: string;
  headers: Record<string, string>;
} {
  if (env.tmdbAuthMode === 'v3_api_key') {
    const url = new URL(sanitizedUrl);
    url.searchParams.set('api_key', env.tmdbToken);
    return {
      requestUrl: url.toString(),
      headers: {
        Accept: 'application/json',
      },
    };
  }

  return {
    requestUrl: sanitizedUrl,
    headers: {
      Authorization: `Bearer ${env.tmdbToken}`,
      Accept: 'application/json',
    },
  };
}

async function readSanitizedTmdbError(
  response: Response
): Promise<{ statusCode?: number; statusMessage?: string }> {
  try {
    const data = (await response.json()) as {
      status_code?: number;
      status_message?: string;
    };
    return {
      statusCode: data.status_code,
      statusMessage: data.status_message,
    };
  } catch {
    return {};
  }
}

async function fetchOnceWithTimeout<T>(sanitizedUrl: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.tmdbTimeoutMs);
  const { requestUrl, headers } = buildOutboundRequest(sanitizedUrl);
  const safePath = new URL(sanitizedUrl).pathname;

  try {
    const response = await fetch(requestUrl, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After') ?? 'several';
      console.warn('[TMDB] Rate limited', { path: safePath, retryAfter });
      throw new ApiError(
        429,
        'TMDB_RATE_LIMITED',
        `TMDB API rate limit reached. Please retry after ${retryAfter} seconds.`
      );
    }

    if (response.status === 404) {
      throw new ApiError(404, 'TMDB_NOT_FOUND', 'Requested resource was not found on TMDB.');
    }

    if (response.status === 401 || response.status === 403) {
      const details = await readSanitizedTmdbError(response);
      console.error('[TMDB] Upstream authentication failure', {
        path: safePath,
        httpStatus: response.status,
        authMode: env.tmdbAuthMode,
        tmdbStatusCode: details.statusCode,
        tmdbMessage: details.statusMessage,
      });
      throw new ApiError(
        502,
        'TMDB_AUTH_ERROR',
        'TMDB authentication failed on the backend. Verify TMDB credentials in server environment variables.'
      );
    }

    if (!response.ok) {
      const details = await readSanitizedTmdbError(response);
      console.error('[TMDB] Upstream HTTP error', {
        path: safePath,
        httpStatus: response.status,
        tmdbStatusCode: details.statusCode,
        tmdbMessage: details.statusMessage,
      });
      throw new ApiError(
        502,
        'TMDB_UPSTREAM_ERROR',
        `TMDB responded with HTTP ${response.status}.`
      );
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      console.error('[TMDB] Request timed out', { path: safePath, timeoutMs: env.tmdbTimeoutMs });
      throw new ApiError(504, 'TMDB_TIMEOUT', 'Upstream TMDB request timed out.');
    }
    console.error('[TMDB] Network error reaching upstream API', { path: safePath });
    throw new ApiError(502, 'TMDB_NETWORK_ERROR', 'Unable to reach TMDB API.');
  } finally {
    clearTimeout(timer);
  }
}

export async function tmdbFetch<T>(
  path: string,
  params?: Record<string, QueryParamValue>,
  ttlMs = CACHE_TTL.short
): Promise<T> {
  const cacheKey = buildSanitizedCacheKey(path, params);

  return cache.getOrLoad<T>(cacheKey, ttlMs, async () => {
    try {
      return await fetchOnceWithTimeout<T>(cacheKey);
    } catch (firstErr) {
      // Safe bounded single retry only for transient network/upstream 5xx/timeout errors; never retry auth/404/429
      const isTransient =
        firstErr instanceof ApiError &&
        (firstErr.code === 'TMDB_NETWORK_ERROR' ||
          firstErr.code === 'TMDB_TIMEOUT' ||
          firstErr.code === 'TMDB_UPSTREAM_ERROR');
      if (!isTransient) {
        throw firstErr;
      }
      await new Promise((resolve) => setTimeout(resolve, 350));
      return fetchOnceWithTimeout<T>(cacheKey);
    }
  });
}

export async function verifyTmdbConnection(): Promise<{
  connected: boolean;
  authMode: typeof env.tmdbAuthMode;
  error?: string;
}> {
  try {
    await fetchOnceWithTimeout<{ images?: unknown }>(buildSanitizedCacheKey('/configuration'));
    return { connected: true, authMode: env.tmdbAuthMode };
  } catch (err) {
    return {
      connected: false,
      authMode: env.tmdbAuthMode,
      error: err instanceof Error ? err.message : 'TMDB verification failed.',
    };
  }
}

export async function getMovieGenreMap(): Promise<Map<number, string>> {
  const data = await tmdbFetch<{ genres: TmdbGenre[] }>(
    '/genre/movie/list',
    { language: 'en-US' },
    CACHE_TTL.long
  );
  return new Map(data.genres.map((g) => [g.id, g.name]));
}

export async function getTvGenreMap(): Promise<Map<number, string>> {
  const data = await tmdbFetch<{ genres: TmdbGenre[] }>(
    '/genre/tv/list',
    { language: 'en-US' },
    CACHE_TTL.long
  );
  return new Map(data.genres.map((g) => [g.id, g.name]));
}

export { CACHE_TTL };
