import { MediaType } from '@/types/cineverse';
import { authorizedJsonFetch } from './authApi';

export interface AdminOverviewData {
  windowDays: number;
  activeWindowDefinition: string;
  metrics: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    referencedTitles: number;
    totalReviews: number;
    totalDiscussions: number;
    totalComments: number;
    totalRatings: number;
    totalReminders: number;
    totalFeaturedTitles: number;
    reportedContentCount: number | null;
  };
  registrationsOverTime: { date: string; count: number }[];
  recentActivity: {
    id: string;
    activityType: string;
    tmdbId: number | null;
    mediaType: MediaType | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
    user: { id: string; name: string; username: string };
  }[];
  recentModerationEvents: AdminAuditLogEntry[];
}

export interface AdminUserItem {
  id: string;
  name: string;
  username: string;
  email: string;
  bio: string;
  avatar: string | null;
  avatarInitials: string;
  role: 'USER' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED';
  suspendedAt: string | null;
  suspensionReason: string | null;
  createdAt: string;
  counts: {
    reviews: number;
    discussions: number;
    comments: number;
    ratings: number;
    watchlist: number;
  };
}

export interface AdminUserDetail extends AdminUserItem {
  updatedAt: string;
  counts: AdminUserItem['counts'] & {
    favourites: number;
    watchedTitles: number;
  };
  recentActivity: {
    id: string;
    activityType: string;
    tmdbId: number | null;
    mediaType: MediaType | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
  }[];
}

export interface AdminModerationReview {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  rating: number | null;
  title: string;
  content: string;
  containsSpoilers: boolean;
  interactionsCount: number;
  createdAt: string;
  author: { id: string; name: string; username: string };
}

export interface AdminModerationDiscussion {
  id: string;
  title: string;
  content: string;
  category: string;
  containsSpoilers: boolean;
  tmdbId: number | null;
  mediaType: MediaType | null;
  associatedTitleName: string | null;
  commentCount: number;
  createdAt: string;
  author: { id: string; name: string; username: string };
}

export interface AdminModerationComment {
  id: string;
  discussionId: string;
  discussionTitle: string;
  parentCommentId: string | null;
  content: string;
  containsSpoilers: boolean;
  likesCount: number;
  repliesCount: number;
  createdAt: string;
  author: { id: string; name: string; username: string };
}

export interface AdminFeaturedItem {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  section: 'FEATURED_HERO' | 'HOMEPAGE_SPOTLIGHT' | 'CURATED_COLLECTION';
  editorialLabel: string | null;
  collectionName: string | null;
  priority: number;
  isActive: boolean;
  createdAt: string;
  createdBy: { id: string; name: string; username: string };
}

export interface AdminEditorialItem {
  id: string;
  kind: 'ANNOUNCEMENT' | 'EDITORIAL_NOTE';
  title: string;
  summary: string;
  category: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; name: string; username: string };
}

export interface AdminAuditLogEntry {
  id: string;
  actionType: string;
  targetEntity: string;
  targetId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  admin: { id: string; name: string; username: string };
}

interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export const adminApi = {
  getOverview(days = 30) {
    return authorizedJsonFetch<AdminOverviewData>(`/admin/overview?days=${days}`);
  },

  getUsers(params: {
    q?: string;
    role?: string;
    status?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.role && params.role !== 'ALL') query.set('role', params.role);
    if (params.status && params.status !== 'ALL') query.set('status', params.status);
    query.set('page', String(params.page ?? 1));
    query.set('limit', String(params.limit ?? 12));
    return authorizedJsonFetch<Paginated<AdminUserItem>>(`/admin/users?${query.toString()}`);
  },

  getUserDetail(userId: string) {
    return authorizedJsonFetch<{ user: AdminUserDetail }>(
      `/admin/users/${encodeURIComponent(userId)}`
    );
  },

  changeUserRole(userId: string, role: 'USER' | 'ADMIN') {
    return authorizedJsonFetch<{ user: Pick<AdminUserItem, 'id' | 'name' | 'username' | 'email' | 'role' | 'status'> }>(
      `/admin/users/${encodeURIComponent(userId)}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }
    );
  },

  changeUserStatus(userId: string, status: 'ACTIVE' | 'SUSPENDED', reason?: string) {
    return authorizedJsonFetch<{ user: Pick<AdminUserItem, 'id' | 'name' | 'username' | 'email' | 'role' | 'status' | 'suspendedAt' | 'suspensionReason'> }>(
      `/admin/users/${encodeURIComponent(userId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, ...(reason ? { reason } : {}) }),
      }
    );
  },

  getModerationReviews(params: { q?: string; spoilersOnly?: boolean; page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.spoilersOnly) query.set('spoilersOnly', 'true');
    query.set('page', String(params.page ?? 1));
    query.set('limit', '10');
    return authorizedJsonFetch<Paginated<AdminModerationReview>>(
      `/admin/moderation/reviews?${query.toString()}`
    );
  },

  removeReview(reviewId: string, reason?: string) {
    const query = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return authorizedJsonFetch<{ deleted: boolean; reviewId: string }>(
      `/admin/moderation/reviews/${encodeURIComponent(reviewId)}${query}`,
      { method: 'DELETE' }
    );
  },

  getModerationDiscussions(params: { q?: string; category?: string; page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.category && params.category !== 'all') query.set('category', params.category);
    query.set('page', String(params.page ?? 1));
    query.set('limit', '10');
    return authorizedJsonFetch<Paginated<AdminModerationDiscussion>>(
      `/admin/moderation/discussions?${query.toString()}`
    );
  },

  removeDiscussion(discussionId: string, reason?: string) {
    const query = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return authorizedJsonFetch<{ deleted: boolean; discussionId: string }>(
      `/admin/moderation/discussions/${encodeURIComponent(discussionId)}${query}`,
      { method: 'DELETE' }
    );
  },

  getModerationComments(params: { q?: string; page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    query.set('page', String(params.page ?? 1));
    query.set('limit', '10');
    return authorizedJsonFetch<Paginated<AdminModerationComment>>(
      `/admin/moderation/comments?${query.toString()}`
    );
  },

  removeComment(commentId: string, reason?: string) {
    const query = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return authorizedJsonFetch<{ deleted: boolean; commentId: string }>(
      `/admin/moderation/comments/${encodeURIComponent(commentId)}${query}`,
      { method: 'DELETE' }
    );
  },

  getFeaturedTitles() {
    return authorizedJsonFetch<{ items: AdminFeaturedItem[] }>('/admin/featured');
  },

  addFeaturedTitle(payload: {
    tmdbId: number;
    mediaType: MediaType;
    title: string;
    section: 'FEATURED_HERO' | 'HOMEPAGE_SPOTLIGHT' | 'CURATED_COLLECTION';
    editorialLabel?: string | null;
    collectionName?: string | null;
    priority?: number;
    isActive?: boolean;
  }) {
    return authorizedJsonFetch<{ item: AdminFeaturedItem }>('/admin/featured', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        mediaType: payload.mediaType === 'tv' ? 'TV' : 'MOVIE',
      }),
    });
  },

  updateFeaturedTitle(
    id: string,
    updates: {
      editorialLabel?: string | null;
      collectionName?: string | null;
      priority?: number;
      isActive?: boolean;
    }
  ) {
    return authorizedJsonFetch<{ item: AdminFeaturedItem }>(
      `/admin/featured/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  },

  removeFeaturedTitle(id: string) {
    return authorizedJsonFetch<{ deleted: boolean; id: string }>(
      `/admin/featured/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  getEditorialEntries() {
    return authorizedJsonFetch<{ items: AdminEditorialItem[] }>('/admin/editorial');
  },

  createEditorialEntry(payload: {
    kind: 'ANNOUNCEMENT' | 'EDITORIAL_NOTE';
    title: string;
    summary: string;
    category: string;
    isPublished?: boolean;
  }) {
    return authorizedJsonFetch<{ item: AdminEditorialItem }>('/admin/editorial', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateEditorialEntry(
    id: string,
    updates: {
      title?: string;
      summary?: string;
      category?: string;
      isPublished?: boolean;
    }
  ) {
    return authorizedJsonFetch<{ item: AdminEditorialItem }>(
      `/admin/editorial/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  },

  deleteEditorialEntry(id: string) {
    return authorizedJsonFetch<{ deleted: boolean; id: string }>(
      `/admin/editorial/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  getAuditLogs(params: { actionType?: string; targetEntity?: string; page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.actionType && params.actionType !== 'ALL') query.set('actionType', params.actionType);
    if (params.targetEntity && params.targetEntity !== 'ALL') {
      query.set('targetEntity', params.targetEntity);
    }
    query.set('page', String(params.page ?? 1));
    query.set('limit', '15');
    return authorizedJsonFetch<Paginated<AdminAuditLogEntry>>(
      `/admin/audit-logs?${query.toString()}`
    );
  },
};
