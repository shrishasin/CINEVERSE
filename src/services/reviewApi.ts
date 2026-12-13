import { MediaType } from '@/types/cineverse';
import { authorizedJsonFetch, publicJsonFetch } from './authApi';

export interface BackendReviewAuthor {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  avatarInitials: string;
}

export interface BackendReview {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  rating: number | null;
  title: string;
  content: string;
  tags: string[];
  containsSpoilers: boolean;
  createdAt: string;
  updatedAt: string;
  author: BackendReviewAuthor;
  likesCount: number;
  helpfulCount: number;
  likedByMe: boolean;
  helpfulByMe: boolean;
  isOwner: boolean;
}

export interface BackendReviewStats {
  tmdbId: number;
  mediaType: MediaType;
  totalReviews: number;
  averageReviewRating: number;
  spoilerCount: number;
}

function toDbMediaType(mediaType: MediaType): 'MOVIE' | 'TV' {
  return mediaType === 'tv' ? 'TV' : 'MOVIE';
}

export const reviewApi = {
  getReviewsForTitle(
    tmdbId: number,
    mediaType: MediaType,
    options: { sort?: 'newest' | 'oldest' | 'highest' | 'helpful'; page?: number; limit?: number } = {}
  ) {
    const sort = options.sort ?? 'newest';
    const page = options.page ?? 1;
    const limit = options.limit ?? 10;
    return publicJsonFetch<{
      items: BackendReview[];
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
    }>(`/reviews/${tmdbId}?mediaType=${toDbMediaType(mediaType)}&sort=${sort}&page=${page}&limit=${limit}`);
  },

  getReviewById(reviewId: string) {
    return publicJsonFetch<{ review: BackendReview }>(`/reviews/${encodeURIComponent(reviewId)}`);
  },

  getReviewStats(tmdbId: number, mediaType: MediaType) {
    return publicJsonFetch<BackendReviewStats>(
      `/reviews/${tmdbId}/stats?mediaType=${toDbMediaType(mediaType)}`
    );
  },

  createReview(payload: {
    tmdbId: number;
    mediaType: MediaType;
    rating?: number | null;
    title: string;
    content: string;
    tags?: string[];
    containsSpoilers?: boolean;
    titleName?: string;
  }) {
    return authorizedJsonFetch<{ review: BackendReview }>('/reviews', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        mediaType: toDbMediaType(payload.mediaType),
      }),
    });
  },

  updateReview(
    reviewId: string,
    updates: {
      rating?: number | null;
      title?: string;
      content?: string;
      tags?: string[];
      containsSpoilers?: boolean;
    }
  ) {
    return authorizedJsonFetch<{ review: BackendReview }>(
      `/reviews/${encodeURIComponent(reviewId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  },

  deleteReview(reviewId: string) {
    return authorizedJsonFetch<{ deleted: boolean; reviewId: string }>(
      `/reviews/${encodeURIComponent(reviewId)}`,
      { method: 'DELETE' }
    );
  },

  addInteraction(reviewId: string, type: 'LIKE' | 'HELPFUL') {
    return authorizedJsonFetch<{ review: BackendReview }>(
      `/reviews/${encodeURIComponent(reviewId)}/interactions`,
      {
        method: 'POST',
        body: JSON.stringify({ type }),
      }
    );
  },

  removeInteraction(reviewId: string, type: 'LIKE' | 'HELPFUL') {
    return authorizedJsonFetch<{ removed: boolean; review: BackendReview | null }>(
      `/reviews/${encodeURIComponent(reviewId)}/interactions?type=${type}`,
      { method: 'DELETE' }
    );
  },
};
