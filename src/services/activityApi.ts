import { MediaType } from '@/types/cineverse';
import { authorizedJsonFetch, publicJsonFetch } from './authApi';

export interface BackendUserActivity {
  id: string;
  activityType: 'REVIEW' | 'DISCUSSION' | 'RATING' | 'WATCHLIST' | 'FAVOURITE' | 'LIKE';
  tmdbId: number | null;
  mediaType: MediaType | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface PublicActivityUser {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  avatarInitials: string;
  bio: string;
  joinedAt: string;
}

export const activityApi = {
  getMyActivity(page = 1, limit = 25) {
    return authorizedJsonFetch<{
      items: BackendUserActivity[];
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
    }>(`/activity/me?page=${page}&limit=${limit}`);
  },

  getPublicUserActivity(userId: string, page = 1, limit = 20) {
    return publicJsonFetch<{
      user: PublicActivityUser;
      items: BackendUserActivity[];
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
    }>(`/activity/users/${encodeURIComponent(userId)}?page=${page}&limit=${limit}`);
  },
};
