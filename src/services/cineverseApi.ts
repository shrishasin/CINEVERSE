import { API_BASE } from '@/config/api';
import {
  filterDemoTitles,
  getDemoCelebrities,
  getDemoCelebrityById,
  getDemoCharts,
  getDemoGenres,
  getDemoHomeSections,
  getDemoMultiSearch,
  getDemoSeasonDetail,
  getDemoTitleDetail,
} from '@/data/demo/demoCatalog';
import { getStoredWatchRegion } from '@/hooks/useWatchRegion';
import {
  CelebrityProfile,
  DiscoverFilters,
  GenreItem,
  LibraryTitleRef,
  MediaType,
  MultiSearchResultItem,
  PaginatedResponse,
  TitleDetail,
  TitleSummary,
  TvSeasonDetail,
  VideoAsset,
  WatchProvidersResult,
} from '@/types/cineverse';
import type {
  CelebrityProvider,
  ChartsCatalogData,
  DiscoveryProvider,
  HomeCatalogData,
  MovieProvider,
  SearchSuggestionsData,
  TVProvider,
} from '@/services/providers/interfaces';

export type HomeCatalogSections = HomeCatalogData;
export type SearchSuggestionsResult = SearchSuggestionsData;

export const ALL_GENRES: string[] = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Mystery',
  'Romance',
  'Science Fiction',
  'Thriller',
  'War',
];

const GENRE_NAME_TO_MOVIE_ID: Record<string, number> = {
  Action: 28,
  Adventure: 12,
  Animation: 16,
  Comedy: 35,
  Crime: 80,
  Drama: 18,
  Family: 10751,
  Fantasy: 14,
  History: 36,
  Horror: 27,
  Mystery: 9648,
  Romance: 10749,
  'Science Fiction': 878,
  Thriller: 53,
  War: 10752,
};

export const ALL_LANGUAGES: { code: string; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'te', label: 'Telugu' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' },
];

const ENV_FALLBACK_DEFAULT = import.meta.env.VITE_ENABLE_OFFLINE_DEMO_FALLBACK !== 'false';

export interface ProviderRuntimeStatus {
  isOfflineDemoMode: boolean;
  fallbackEnabled: boolean;
  lastApiError: string;
}

let offlineFallbackEnabled = ENV_FALLBACK_DEFAULT;
let runtimeStatus: ProviderRuntimeStatus = {
  isOfflineDemoMode: false,
  fallbackEnabled: offlineFallbackEnabled,
  lastApiError: '',
};

const statusListeners = new Set<() => void>();

function emitStatusChange(): void {
  for (const listener of statusListeners) {
    listener();
  }
}

export function subscribeProviderStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

export function getProviderRuntimeStatus(): ProviderRuntimeStatus {
  return runtimeStatus;
}

export function setOfflineDemoFallbackEnabled(enabled: boolean): void {
  offlineFallbackEnabled = enabled;
  clientCache.clear();
  runtimeStatus = {
    isOfflineDemoMode: enabled ? runtimeStatus.isOfflineDemoMode : false,
    fallbackEnabled: enabled,
    lastApiError: enabled ? runtimeStatus.lastApiError : '',
  };
  emitStatusChange();
}

function markLiveSuccess(): void {
  if (runtimeStatus.isOfflineDemoMode || runtimeStatus.lastApiError) {
    runtimeStatus = {
      isOfflineDemoMode: false,
      fallbackEnabled: offlineFallbackEnabled,
      lastApiError: '',
    };
    emitStatusChange();
  }
}

function normalizeApiData<T>(raw: unknown): T {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.results) && !Array.isArray(obj.items)) {
      return {
        ...obj,
        items: obj.results,
      } as T;
    }
  }
  return raw as T;
}
function markOfflineFallbackActive(reason: string): void {
  runtimeStatus = {
    isOfflineDemoMode: true,
    fallbackEnabled: offlineFallbackEnabled,
    lastApiError: reason,
  };
  emitStatusChange();
}

class ApiClientError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

function isUnavailableError(err: unknown): boolean {
  if (err instanceof DOMException && err.name === 'AbortError') return false;
  if (err instanceof ApiClientError) {
    // Only fall back on transport failure (0) or server/upstream outage (>=500);
    // do not mask genuine 400 validation or 404 not-found errors.
    return err.status === 0 || err.status >= 500;
  }
  return true;
}

interface ClientCacheEntry<T> {
  value: T;
  expiresAt: number;
}

const clientCache = new Map<string, ClientCacheEntry<unknown>>();

async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | undefined>,
  options?: { signal?: AbortSignal; cacheTtlMs?: number }
): Promise<T> {
  const search = new URLSearchParams();
  if (params) {
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== '' && val !== 'all') {
        search.set(key, String(val));
      }
    }
  }
  const qs = search.toString();
  const url = `${API_BASE}${path}${qs ? `?${qs}` : ''}`;
  const ttl = options?.cacheTtlMs ?? 60_000;

  if (ttl > 0) {
    const cached = clientCache.get(url);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.value as T;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: options?.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiClientError(
      err instanceof Error ? err.message : 'Unable to connect to CINEVERSE API server.',
      0,
      'NETWORK_UNREACHABLE'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? ((await response.json().catch(() => null)) as
        | { success: true; data: T }
        | { success: false; error?: { message?: string; code?: string } }
        | T
        | null)
    : null;

  if (!contentType.includes('application/json') && response.ok) {
    throw new ApiClientError(
      `API returned non-JSON response (${contentType || 'unknown'}) from ${url}. Verify VITE_API_BASE_URL points to the backend server.`,
      502,
      'INVALID_API_RESPONSE'
    );
  }

  if (!response.ok || !payload) {
    const errPayload =
      payload && typeof payload === 'object' && 'error' in payload
        ? (payload as { error?: { message?: string; code?: string } }).error
        : undefined;
    const msg = errPayload?.message || `Request failed with status ${response.status}`;
    throw new ApiClientError(msg, response.status, errPayload?.code);
  }

  if (typeof payload === 'object' && 'success' in payload) {
    if (!payload.success) {
      const errPayload = (payload as { error?: { message?: string; code?: string } }).error;
      throw new ApiClientError(
        errPayload?.message || `Request failed with status ${response.status}`,
        response.status,
        errPayload?.code
      );
    }
    const unwrapped = normalizeApiData<T>((payload as { data: unknown }).data);
    markLiveSuccess();
    if (ttl > 0) {
      clientCache.set(url, { value: unwrapped, expiresAt: Date.now() + ttl });
    }
    return unwrapped;
  }

  // Fallback for direct JSON payloads without { success, data } wrapper
  const normalized = normalizeApiData<T>(payload);
  markLiveSuccess();
  if (ttl > 0) {
    clientCache.set(url, { value: normalized, expiresAt: Date.now() + ttl });
  }
  return normalized;
}

async function withControlledFallback<T>(
  liveCall: () => Promise<T>,
  demoFallback: () => T,
  endpointLabel = 'tmdb-proxy'
): Promise<T> {
  try {
    return await liveCall();
  } catch (err) {
    if (offlineFallbackEnabled && isUnavailableError(err)) {
      const status = err instanceof ApiClientError ? err.status : 0;
      const code = err instanceof ApiClientError ? err.code : 'UNKNOWN';
      const msg = err instanceof Error ? err.message : 'Live TMDB proxy unavailable.';
      console.warn('[CINEVERSE] Live API request failed; activating Offline Demo Mode fallback', {
        endpoint: endpointLabel,
        apiBase: API_BASE,
        status,
        code,
        message: msg,
      });
      markOfflineFallbackActive(msg);
      return demoFallback();
    }
    throw err;
  }
}

export const cineverseApi = {
  async checkHealth(signal?: AbortSignal): Promise<{ ok: boolean; tmdbConfigured: boolean }> {
    const tmdbHealthUrl = `${API_BASE}/health/tmdb`;
    const res = await fetch(tmdbHealthUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
    const data = (await res.json().catch(() => null)) as
      | { success?: boolean; connected?: boolean; error?: string }
      | null;
    if (!res.ok || !data?.success || !data?.connected) {
      console.warn('[CINEVERSE] Health check failed', {
        url: tmdbHealthUrl,
        status: res.status,
        error: data?.error,
      });
      throw new ApiClientError(data?.error || 'TMDB health check failed.', res.status);
    }
    clientCache.clear();
    markLiveSuccess();
    return { ok: true, tmdbConfigured: true };
  },

  async getHomeSections(
    favoriteGenres: string[] = [],
    signal?: AbortSignal
  ): Promise<HomeCatalogSections> {
    const genreIds = favoriteGenres
      .map((name) => GENRE_NAME_TO_MOVIE_ID[name])
      .filter((id): id is number => Boolean(id));

    return withControlledFallback(
      () =>
        apiGet<HomeCatalogSections>(
          '/home',
          genreIds.length > 0 ? { favoriteGenres: genreIds.join(',') } : undefined,
          { signal, cacheTtlMs: 120_000 }
        ),
      () => getDemoHomeSections()
    );
  },

  async getGenres(mediaType: MediaType, signal?: AbortSignal): Promise<GenreItem[]> {
    const endpoint = mediaType === 'tv' ? '/tv/genres' : '/movies/genres';
    return withControlledFallback(
      () => apiGet<GenreItem[]>(endpoint, undefined, { signal, cacheTtlMs: 600_000 }),
      () => getDemoGenres(mediaType)
    );
  },

  async discoverTitles(
    filters: DiscoverFilters,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TitleSummary>> {
    const {
      query = '',
      mediaType = 'movie',
      genre = 'all',
      year = 'all',
      language = 'all',
      minRating = 0,
      status = 'all',
      region = 'all',
      sortBy = 'popularity',
      page = 1,
    } = filters;

    const trimmedQuery = query.trim();

    return withControlledFallback(
      () => {
        if (mediaType === 'tv') {
          if (trimmedQuery) {
            return apiGet<PaginatedResponse<TitleSummary>>(
              '/tv/search',
              { query: trimmedQuery, year, page },
              { signal, cacheTtlMs: 60_000 }
            );
          }
          return apiGet<PaginatedResponse<TitleSummary>>(
            '/tv/discover',
            { genre, year, language, minRating: minRating || undefined, sortBy, page },
            { signal, cacheTtlMs: 60_000 }
          );
        }

        if (trimmedQuery) {
          return apiGet<PaginatedResponse<TitleSummary>>(
            '/movies/search',
            { query: trimmedQuery, year, page },
            { signal, cacheTtlMs: 60_000 }
          );
        }

        return apiGet<PaginatedResponse<TitleSummary>>(
          '/movies/discover',
          {
            genre,
            year,
            language,
            minRating: minRating || undefined,
            status,
            region,
            sortBy,
            page,
          },
          { signal, cacheTtlMs: 60_000 }
        );
      },
      () => filterDemoTitles(filters)
    );
  },

  async getTitleById(
    id: number,
    mediaType: MediaType = 'movie',
    signal?: AbortSignal,
    region = getStoredWatchRegion()
  ): Promise<TitleDetail> {
    const path = mediaType === 'tv' ? `/tv/${id}` : `/movies/${id}`;
    return withControlledFallback(
      () => apiGet<TitleDetail>(path, { region }, { signal, cacheTtlMs: 180_000 }),
      () => getDemoTitleDetail(id, mediaType, region)
    );
  },

  async getWatchProviders(
    id: number,
    mediaType: MediaType = 'movie',
    region = getStoredWatchRegion(),
    signal?: AbortSignal
  ): Promise<WatchProvidersResult> {
    const path = mediaType === 'tv' ? `/tv/${id}/providers` : `/movies/${id}/providers`;
    return withControlledFallback(
      () => apiGet<WatchProvidersResult>(path, { region }, { signal, cacheTtlMs: 180_000 }),
      () => ({ providers: [], regionUsed: region, availableRegions: [] })
    );
  },

  async getTitleVideos(
    id: number,
    mediaType: MediaType = 'movie',
    signal?: AbortSignal
  ): Promise<VideoAsset[]> {
    return withControlledFallback(
      async () => {
        if (mediaType === 'tv') {
          const tv = await apiGet<TitleDetail>(
            `/tv/${id}`,
            { region: getStoredWatchRegion() },
            { signal, cacheTtlMs: 180_000 }
          );
          return tv.videos;
        }
        return apiGet<VideoAsset[]>(`/movies/${id}/videos`, undefined, {
          signal,
          cacheTtlMs: 180_000,
        });
      },
      () => []
    );
  },

  async getTitlesByRefs(
    refs: LibraryTitleRef[],
    signal?: AbortSignal
  ): Promise<TitleSummary[]> {
    if (refs.length === 0) return [];
    const results = await Promise.all(
      refs.map(async (ref) => {
        try {
          return await this.getTitleById(ref.id, ref.mediaType, signal);
        } catch {
          return null;
        }
      })
    );
    return results.filter((item): item is TitleDetail => item !== null);
  },

  async getCelebrities(
    query = '',
    page = 1,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<CelebrityProfile>> {
    const trimmed = query.trim();
    return withControlledFallback(
      () => {
        if (trimmed) {
          return apiGet<PaginatedResponse<CelebrityProfile>>(
            '/people/search',
            { query: trimmed, page },
            { signal, cacheTtlMs: 60_000 }
          );
        }
        return apiGet<PaginatedResponse<CelebrityProfile>>(
          '/people/popular',
          { page },
          { signal, cacheTtlMs: 120_000 }
        );
      },
      () => getDemoCelebrities(trimmed)
    );
  },

  async getCelebrityById(id: number, signal?: AbortSignal): Promise<CelebrityProfile> {
    return withControlledFallback(
      () =>
        apiGet<CelebrityProfile>(`/people/${id}`, undefined, {
          signal,
          cacheTtlMs: 180_000,
        }),
      () => getDemoCelebrityById(id)
    );
  },

  async searchSuggestions(
    query: string,
    signal?: AbortSignal
  ): Promise<SearchSuggestionsResult> {
    const trimmed = query.trim();
    if (!trimmed) return { titles: [], celebrities: [] };
    return withControlledFallback(
      () =>
        apiGet<SearchSuggestionsResult>(
          '/search/suggest',
          { q: trimmed },
          { signal, cacheTtlMs: 45_000 }
        ),
      () => {
        const multi = getDemoMultiSearch(trimmed);
        return {
          titles: multi.items
            .filter(
              (item): item is { resultType: 'movie' | 'tv'; title: TitleSummary } =>
                item.resultType !== 'person'
            )
            .map((item) => item.title)
            .slice(0, 5),
          celebrities: multi.items
            .filter(
              (item): item is { resultType: 'person'; person: CelebrityProfile } =>
                item.resultType === 'person'
            )
            .map((item) => item.person)
            .slice(0, 3),
        };
      }
    );
  },

  async multiSearch(
    query: string,
    page = 1,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<MultiSearchResultItem>> {
    const trimmed = query.trim();
    if (!trimmed) {
      return { items: [], page: 1, pageSize: 20, totalItems: 0, totalPages: 1 };
    }
    return withControlledFallback(
      () =>
        apiGet<PaginatedResponse<MultiSearchResultItem>>(
          '/search/multi',
          { query: trimmed, page },
          { signal, cacheTtlMs: 45_000 }
        ),
      () => getDemoMultiSearch(trimmed)
    );
  },

  async getCharts(signal?: AbortSignal): Promise<ChartsCatalogData> {
    return withControlledFallback(
      async () => {
        const [topMovies, topTvShows, trending, popularCelebrities, upcoming] = await Promise.all([
          apiGet<PaginatedResponse<TitleSummary>>('/movies/top-rated', { page: 1 }, { signal }),
          apiGet<PaginatedResponse<TitleSummary>>('/tv/top-rated', { page: 1 }, { signal }),
          apiGet<PaginatedResponse<TitleSummary>>('/movies/trending', { page: 1 }, { signal }),
          apiGet<PaginatedResponse<CelebrityProfile>>('/people/popular', { page: 1 }, { signal }),
          apiGet<PaginatedResponse<TitleSummary>>('/movies/upcoming', { page: 1 }, { signal }),
        ]);

        return {
          topMovies: topMovies.items,
          topTvShows: topTvShows.items,
          trending: trending.items,
          popularCelebrities: popularCelebrities.items,
          upcoming: upcoming.items,
        };
      },
      () => getDemoCharts()
    );
  },

  async getTrending(
    mediaType: MediaType = 'movie',
    page = 1,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TitleSummary>> {
    const path = mediaType === 'tv' ? '/tv/trending' : '/movies/trending';
    return withControlledFallback(
      () => apiGet<PaginatedResponse<TitleSummary>>(path, { page }, { signal, cacheTtlMs: 90_000 }),
      () => filterDemoTitles({ mediaType, page })
    );
  },

  async getTopRated(
    mediaType: MediaType = 'movie',
    page = 1,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TitleSummary>> {
    const path = mediaType === 'tv' ? '/tv/top-rated' : '/movies/top-rated';
    return withControlledFallback(
      () => apiGet<PaginatedResponse<TitleSummary>>(path, { page }, { signal, cacheTtlMs: 90_000 }),
      () => filterDemoTitles({ mediaType, sortBy: 'rating', page })
    );
  },

  async getNowPlaying(
    page = 1,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TitleSummary>> {
    return withControlledFallback(
      () =>
        apiGet<PaginatedResponse<TitleSummary>>(
          '/movies/now-playing',
          { page },
          { signal, cacheTtlMs: 90_000 }
        ),
      () => filterDemoTitles({ mediaType: 'movie', page })
    );
  },

  async getTvOnTheAir(
    page = 1,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TitleSummary>> {
    return withControlledFallback(
      () =>
        apiGet<PaginatedResponse<TitleSummary>>(
          '/tv/on-the-air',
          { page },
          { signal, cacheTtlMs: 90_000 }
        ),
      () => filterDemoTitles({ mediaType: 'tv', page })
    );
  },

  async getTvAiringToday(
    page = 1,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TitleSummary>> {
    return withControlledFallback(
      () =>
        apiGet<PaginatedResponse<TitleSummary>>(
          '/tv/airing-today',
          { page },
          { signal, cacheTtlMs: 90_000 }
        ),
      () => filterDemoTitles({ mediaType: 'tv', page })
    );
  },

  async getTvSeasonDetail(
    tvId: number,
    seasonNumber: number,
    signal?: AbortSignal
  ): Promise<TvSeasonDetail> {
    return withControlledFallback(
      () =>
        apiGet<TvSeasonDetail>(
          `/tv/${tvId}/season/${seasonNumber}`,
          undefined,
          { signal, cacheTtlMs: 180_000 }
        ),
      () => getDemoSeasonDetail(tvId, seasonNumber)
    );
  },

  async getSimilarTitles(
    id: number,
    mediaType: MediaType = 'movie',
    signal?: AbortSignal
  ): Promise<TitleSummary[]> {
    return withControlledFallback(
      async () => {
        if (mediaType === 'tv') {
          const tv = await apiGet<TitleDetail>(`/tv/${id}`, { region: getStoredWatchRegion() }, { signal, cacheTtlMs: 180_000 });
          return tv.similar;
        }
        const res = await apiGet<PaginatedResponse<TitleSummary>>(
          `/movies/${id}/similar`,
          { page: 1 },
          { signal, cacheTtlMs: 120_000 }
        );
        return res.items;
      },
      () => getDemoTitleDetail(id, mediaType).similar
    );
  },
};

class TmdbMovieService implements MovieProvider {
  getGenres(signal?: AbortSignal): Promise<GenreItem[]> {
    return cineverseApi.getGenres('movie', signal);
  }
  discover(filters: DiscoverFilters, signal?: AbortSignal): Promise<PaginatedResponse<TitleSummary>> {
    return cineverseApi.discoverTitles({ ...filters, mediaType: 'movie' }, signal);
  }
  getDetail(id: number, signal?: AbortSignal, region?: string): Promise<TitleDetail> {
    return cineverseApi.getTitleById(id, 'movie', signal, region);
  }
  getWatchProviders(
    id: number,
    region?: string,
    signal?: AbortSignal
  ): Promise<WatchProvidersResult> {
    return cineverseApi.getWatchProviders(id, 'movie', region, signal);
  }
}

class TmdbTvService implements TVProvider {
  getGenres(signal?: AbortSignal): Promise<GenreItem[]> {
    return cineverseApi.getGenres('tv', signal);
  }
  discover(filters: DiscoverFilters, signal?: AbortSignal): Promise<PaginatedResponse<TitleSummary>> {
    return cineverseApi.discoverTitles({ ...filters, mediaType: 'tv' }, signal);
  }
  getDetail(id: number, signal?: AbortSignal, region?: string): Promise<TitleDetail> {
    return cineverseApi.getTitleById(id, 'tv', signal, region);
  }
  getWatchProviders(
    id: number,
    region?: string,
    signal?: AbortSignal
  ): Promise<WatchProvidersResult> {
    return cineverseApi.getWatchProviders(id, 'tv', region, signal);
  }
  getOnTheAir(page = 1, signal?: AbortSignal): Promise<PaginatedResponse<TitleSummary>> {
    return cineverseApi.getTvOnTheAir(page, signal);
  }
  getAiringToday(page = 1, signal?: AbortSignal): Promise<PaginatedResponse<TitleSummary>> {
    return cineverseApi.getTvAiringToday(page, signal);
  }
  getSeasonDetail(
    tvId: number,
    seasonNumber: number,
    signal?: AbortSignal
  ): Promise<TvSeasonDetail> {
    return cineverseApi.getTvSeasonDetail(tvId, seasonNumber, signal);
  }
}

class TmdbCelebrityService implements CelebrityProvider {
  getPopular(page = 1, signal?: AbortSignal): Promise<PaginatedResponse<CelebrityProfile>> {
    return cineverseApi.getCelebrities('', page, signal);
  }
  search(query: string, page = 1, signal?: AbortSignal): Promise<PaginatedResponse<CelebrityProfile>> {
    return cineverseApi.getCelebrities(query, page, signal);
  }
  getById(id: number, signal?: AbortSignal): Promise<CelebrityProfile> {
    return cineverseApi.getCelebrityById(id, signal);
  }
}

class TmdbDiscoveryService implements DiscoveryProvider {
  getHomeSections(favoriteGenres?: string[], signal?: AbortSignal): Promise<HomeCatalogData> {
    return cineverseApi.getHomeSections(favoriteGenres, signal);
  }
  getGenres(mediaType: MediaType, signal?: AbortSignal): Promise<GenreItem[]> {
    return cineverseApi.getGenres(mediaType, signal);
  }
  discoverTitles(
    filters: DiscoverFilters,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TitleSummary>> {
    return cineverseApi.discoverTitles(filters, signal);
  }
  getTitleById(
    id: number,
    mediaType: MediaType = 'movie',
    signal?: AbortSignal,
    region?: string
  ): Promise<TitleDetail> {
    return cineverseApi.getTitleById(id, mediaType, signal, region);
  }
  getTitleVideos(id: number, mediaType: MediaType = 'movie', signal?: AbortSignal): Promise<VideoAsset[]> {
    return cineverseApi.getTitleVideos(id, mediaType, signal);
  }
  getTitlesByRefs(refs: LibraryTitleRef[], signal?: AbortSignal): Promise<TitleSummary[]> {
    return cineverseApi.getTitlesByRefs(refs, signal);
  }
  searchSuggestions(query: string, signal?: AbortSignal): Promise<SearchSuggestionsData> {
    return cineverseApi.searchSuggestions(query, signal);
  }
  multiSearch(
    query: string,
    page = 1,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<MultiSearchResultItem>> {
    return cineverseApi.multiSearch(query, page, signal);
  }
  getCharts(signal?: AbortSignal): Promise<ChartsCatalogData> {
    return cineverseApi.getCharts(signal);
  }
}

export const movieProvider: MovieProvider = new TmdbMovieService();
export const tvProvider: TVProvider = new TmdbTvService();
export const celebrityProvider: CelebrityProvider = new TmdbCelebrityService();
export const discoveryProvider: DiscoveryProvider = new TmdbDiscoveryService();
