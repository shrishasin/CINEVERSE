import { MediaType } from '@/types/cineverse';
import { authorizedJsonFetch } from './authApi';

export interface BackendLibraryRecord {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  addedAt?: string;
  watchedAt?: string;
}

export interface PaginatedLibraryResponse {
  items: BackendLibraryRecord[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

function toDbMediaType(mediaType: MediaType): 'MOVIE' | 'TV' {
  return mediaType === 'tv' ? 'TV' : 'MOVIE';
}

export const libraryApi = {
  getWatchlist(page = 1, limit = 50) {
    return authorizedJsonFetch<PaginatedLibraryResponse>(
      `/library/watchlist?page=${page}&limit=${limit}`
    );
  },

  addToWatchlist(tmdbId: number, mediaType: MediaType, titleName?: string) {
    return authorizedJsonFetch<{ item: BackendLibraryRecord; alreadyExisted: boolean }>(
      '/library/watchlist',
      {
        method: 'POST',
        body: JSON.stringify({
          tmdbId,
          mediaType: toDbMediaType(mediaType),
          ...(titleName ? { titleName } : {}),
        }),
      }
    );
  },

  removeFromWatchlist(tmdbId: number, mediaType: MediaType) {
    return authorizedJsonFetch<{ removed: boolean; tmdbId: number; mediaType: MediaType }>(
      `/library/watchlist/${tmdbId}?mediaType=${toDbMediaType(mediaType)}`,
      { method: 'DELETE' }
    );
  },

  getFavourites(page = 1, limit = 50) {
    return authorizedJsonFetch<PaginatedLibraryResponse>(
      `/library/favourites?page=${page}&limit=${limit}`
    );
  },

  addFavourite(tmdbId: number, mediaType: MediaType, titleName?: string) {
    return authorizedJsonFetch<{ item: BackendLibraryRecord; alreadyExisted: boolean }>(
      '/library/favourites',
      {
        method: 'POST',
        body: JSON.stringify({
          tmdbId,
          mediaType: toDbMediaType(mediaType),
          ...(titleName ? { titleName } : {}),
        }),
      }
    );
  },

  removeFavourite(tmdbId: number, mediaType: MediaType) {
    return authorizedJsonFetch<{ removed: boolean; tmdbId: number; mediaType: MediaType }>(
      `/library/favourites/${tmdbId}?mediaType=${toDbMediaType(mediaType)}`,
      { method: 'DELETE' }
    );
  },

  getWatched(page = 1, limit = 50) {
    return authorizedJsonFetch<PaginatedLibraryResponse>(
      `/library/watched?page=${page}&limit=${limit}`
    );
  },

  markWatched(tmdbId: number, mediaType: MediaType, titleName?: string) {
    return authorizedJsonFetch<{ item: BackendLibraryRecord; alreadyExisted: boolean }>(
      '/library/watched',
      {
        method: 'POST',
        body: JSON.stringify({
          tmdbId,
          mediaType: toDbMediaType(mediaType),
          ...(titleName ? { titleName } : {}),
        }),
      }
    );
  },

  unmarkWatched(tmdbId: number, mediaType: MediaType) {
    return authorizedJsonFetch<{ removed: boolean; tmdbId: number; mediaType: MediaType }>(
      `/library/watched/${tmdbId}?mediaType=${toDbMediaType(mediaType)}`,
      { method: 'DELETE' }
    );
  },
};
