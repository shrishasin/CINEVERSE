import { MediaType } from '@/types/cineverse';
import { authorizedJsonFetch, publicJsonFetch } from './authApi';

export interface BackendDiscussionAuthor {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  avatarInitials: string;
}

export interface BackendDiscussion {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  containsSpoilers: boolean;
  tmdbId: number | null;
  mediaType: MediaType | null;
  associatedTitleName: string | null;
  createdAt: string;
  updatedAt: string;
  author: BackendDiscussionAuthor;
  commentCount: number;
  trendScore: number;
  isOwner: boolean;
}

export interface BackendCommentNode {
  id: string;
  discussionId: string;
  parentCommentId: string | null;
  content: string;
  containsSpoilers: boolean;
  createdAt: string;
  updatedAt: string;
  author: BackendDiscussionAuthor;
  likesCount: number;
  likedByMe: boolean;
  isOwner: boolean;
  replies: BackendCommentNode[];
}

export const discussionApi = {
  getDiscussions(params: {
    page?: number;
    limit?: number;
    category?: string;
    tmdbId?: number;
    mediaType?: MediaType;
    q?: string;
    sort?: 'trending' | 'newest';
  } = {}) {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.category && params.category !== 'all') query.set('category', params.category);
    if (params.tmdbId) query.set('tmdbId', String(params.tmdbId));
    if (params.mediaType) query.set('mediaType', params.mediaType === 'tv' ? 'TV' : 'MOVIE');
    if (params.q) query.set('q', params.q);
    if (params.sort) query.set('sort', params.sort);

    return publicJsonFetch<{
      items: BackendDiscussion[];
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
    }>(`/discussions?${query.toString()}`);
  },

  getDiscussion(discussionId: string) {
    return publicJsonFetch<{ discussion: BackendDiscussion }>(
      `/discussions/${encodeURIComponent(discussionId)}`
    );
  },

  getComments(discussionId: string) {
    return publicJsonFetch<{
      items: BackendCommentNode[];
      totalComments: number;
    }>(`/discussions/${encodeURIComponent(discussionId)}/comments`);
  },

  createDiscussion(payload: {
    title: string;
    content: string;
    category: string;
    tags?: string[];
    containsSpoilers?: boolean;
    tmdbId?: number | null;
    mediaType?: MediaType | null;
    associatedTitleName?: string | null;
  }) {
    return authorizedJsonFetch<{ discussion: BackendDiscussion }>('/discussions', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        mediaType: payload.mediaType
          ? payload.mediaType === 'tv'
            ? 'TV'
            : 'MOVIE'
          : null,
      }),
    });
  },

  updateDiscussion(
    discussionId: string,
    updates: {
      title?: string;
      content?: string;
      category?: string;
      tags?: string[];
      containsSpoilers?: boolean;
    }
  ) {
    return authorizedJsonFetch<{ discussion: BackendDiscussion }>(
      `/discussions/${encodeURIComponent(discussionId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  },

  deleteDiscussion(discussionId: string) {
    return authorizedJsonFetch<{ deleted: boolean; discussionId: string }>(
      `/discussions/${encodeURIComponent(discussionId)}`,
      { method: 'DELETE' }
    );
  },

  createComment(
    discussionId: string,
    payload: {
      content: string;
      parentCommentId?: string | null;
      containsSpoilers?: boolean;
    }
  ) {
    return authorizedJsonFetch<{ comment: BackendCommentNode }>(
      `/discussions/${encodeURIComponent(discussionId)}/comments`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  updateComment(commentId: string, updates: { content?: string; containsSpoilers?: boolean }) {
    return authorizedJsonFetch<{ comment: BackendCommentNode }>(
      `/comments/${encodeURIComponent(commentId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }
    );
  },

  deleteComment(commentId: string) {
    return authorizedJsonFetch<{ deleted: boolean; commentId: string }>(
      `/comments/${encodeURIComponent(commentId)}`,
      { method: 'DELETE' }
    );
  },

  likeComment(commentId: string) {
    return authorizedJsonFetch<{ comment: BackendCommentNode }>(
      `/comments/${encodeURIComponent(commentId)}/interactions`,
      { method: 'POST', body: JSON.stringify({ type: 'LIKE' }) }
    );
  },

  unlikeComment(commentId: string) {
    return authorizedJsonFetch<{ removed: boolean; comment: BackendCommentNode | null }>(
      `/comments/${encodeURIComponent(commentId)}/interactions`,
      { method: 'DELETE' }
    );
  },
};
