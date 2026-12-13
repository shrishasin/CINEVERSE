import { MediaType } from '@/types/cineverse';
import { authorizedJsonFetch, publicJsonFetch } from './authApi';

export interface BackendRatingStats {
  tmdbId: number;
  mediaType: MediaType;
  averageRating: number;
  totalRatings: number;
  distribution: { score: number; count: number }[];
  userRating: number | null;
}

export interface BackendUserRatingRecord {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  rating: number;
  updatedAt: string;
}

function toDbMediaType(mediaType: MediaType): 'MOVIE' | 'TV' {
  return mediaType === 'tv' ? 'TV' : 'MOVIE';
}

export const ratingApi = {
  getStats(tmdbId: number, mediaType: MediaType) {
    return publicJsonFetch<BackendRatingStats>(
      `/ratings/${tmdbId}/stats?mediaType=${toDbMediaType(mediaType)}`
    );
  },

  getTitleRatings(tmdbId: number, mediaType: MediaType) {
    return publicJsonFetch<BackendRatingStats>(
      `/ratings/${tmdbId}?mediaType=${toDbMediaType(mediaType)}`
    );
  },

  getMyRatings(page = 1, limit = 50) {
    return authorizedJsonFetch<{
      items: BackendUserRatingRecord[];
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
    }>(`/ratings/me?page=${page}&limit=${limit}`);
  },

  submitRating(tmdbId: number, mediaType: MediaType, rating: number, titleName?: string) {
    return authorizedJsonFetch<{
      rating: BackendUserRatingRecord;
      stats: BackendRatingStats;
    }>('/ratings', {
      method: 'POST',
      body: JSON.stringify({
        tmdbId,
        mediaType: toDbMediaType(mediaType),
        rating,
        ...(titleName ? { titleName } : {}),
      }),
    });
  },

  updateRating(tmdbId: number, mediaType: MediaType, rating: number) {
    return authorizedJsonFetch<{
      rating: BackendUserRatingRecord;
      stats: BackendRatingStats;
    }>(`/ratings/${tmdbId}?mediaType=${toDbMediaType(mediaType)}`, {
      method: 'PATCH',
      body: JSON.stringify({ rating }),
    });
  },

  deleteRating(tmdbId: number, mediaType: MediaType) {
    return authorizedJsonFetch<{
      removed: boolean;
      stats: BackendRatingStats;
    }>(`/ratings/${tmdbId}?mediaType=${toDbMediaType(mediaType)}`, {
      method: 'DELETE',
    });
  },
};
