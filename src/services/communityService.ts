import {
  DEMO_ACTIVITIES,
  DEMO_COMMENTS,
  DEMO_DISCUSSIONS,
  DEMO_RATING_DISTRIBUTIONS,
  DEMO_REVIEWS,
  DEMO_USERS,
} from '@/data/demo/demoCommunity';
import {
  CommunityActivityItem,
  CommunityInteractionState,
  CommunityRatingStats,
  CommunityReview,
  CommunityUser,
  Discussion,
  DiscussionCategory,
  DiscussionComment,
  ReviewSortOption,
} from '@/types/community';
import { MediaType } from '@/types/cineverse';
import type { CommunityProvider } from '@/services/providers/interfaces';
import {
  generateStableId,
  readSafeStorage,
  removeSafeStorage,
  toTitleKey,
  writeSafeStorage,
} from '@/utils/safeStorage';

const KEYS = {
  reviews: 'cineverse_reviews_v1',
  discussions: 'cineverse_discussions_v1',
  comments: 'cineverse_comments_v1',
  interactions: 'cineverse_community_interactions_v1',
  activity: 'cineverse_community_activity_v1',
};

const SYNC_EVENT = 'cineverse:community-updated';

const DEFAULT_INTERACTIONS: CommunityInteractionState = {
  likedReviewIds: [],
  helpfulReviewIds: [],
  likedDiscussionIds: [],
  likedCommentIds: [],
  revealedSpoilerIds: [],
};

function notifySync(): void {
  window.dispatchEvent(new CustomEvent(SYNC_EVENT));
}

function getLocalReviews(): CommunityReview[] {
  return readSafeStorage<CommunityReview[]>(KEYS.reviews, [], Array.isArray);
}

function getLocalDiscussions(): Discussion[] {
  return readSafeStorage<Discussion[]>(KEYS.discussions, [], Array.isArray);
}

function getLocalComments(): DiscussionComment[] {
  return readSafeStorage<DiscussionComment[]>(KEYS.comments, [], Array.isArray);
}

function getLocalActivities(): CommunityActivityItem[] {
  return readSafeStorage<CommunityActivityItem[]>(KEYS.activity, [], Array.isArray);
}

function pushLocalActivity(entry: Omit<CommunityActivityItem, 'id' | 'createdAt' | 'isLocalUser'>): void {
  const list = getLocalActivities();
  const next: CommunityActivityItem = {
    ...entry,
    id: generateStableId('act'),
    createdAt: new Date().toISOString(),
    isLocalUser: true,
  };
  writeSafeStorage(KEYS.activity, [next, ...list].slice(0, 40));
}

export const DISCUSSION_CATEGORIES: DiscussionCategory[] = [
  'General Discussion',
  'Theories and Predictions',
  'Ending Explained',
  'Characters and Casting',
  'Recommendations',
  'News and Announcements',
];

export const communityService: CommunityProvider & {
  syncEventName: string;
  getInteractions(): CommunityInteractionState;
  getUserByUsername(username: string): CommunityUser | null;
  toggleReviewLike(
    reviewId: string,
    actor?: { username: string; name: string; initials: string; titleName?: string; url?: string }
  ): boolean;
  toggleReviewHelpful(reviewId: string): boolean;
  toggleDiscussionLike(discussionId: string): boolean;
  getAllComments(): DiscussionComment[];
  saveComment(input: {
    id?: string;
    discussionId: string;
    parentId: string | null;
    authorUsername: string;
    authorName: string;
    authorInitials: string;
    content: string;
    hasSpoiler: boolean;
  }): DiscussionComment;
  deleteComment(commentId: string): void;
  toggleCommentLike(commentId: string): boolean;
  revealSpoiler(itemId: string): void;
  hideSpoiler(itemId: string): void;
  recordLibraryActivity(entry: Omit<CommunityActivityItem, 'id' | 'createdAt' | 'isLocalUser'>): void;
  resetLocalCommunityData(): void;
} = {
  syncEventName: SYNC_EVENT,

  getInteractions(): CommunityInteractionState {
    const raw = readSafeStorage<CommunityInteractionState>(KEYS.interactions, DEFAULT_INTERACTIONS);
    return {
      likedReviewIds: Array.isArray(raw.likedReviewIds) ? raw.likedReviewIds : [],
      helpfulReviewIds: Array.isArray(raw.helpfulReviewIds) ? raw.helpfulReviewIds : [],
      likedDiscussionIds: Array.isArray(raw.likedDiscussionIds) ? raw.likedDiscussionIds : [],
      likedCommentIds: Array.isArray(raw.likedCommentIds) ? raw.likedCommentIds : [],
      revealedSpoilerIds: Array.isArray(raw.revealedSpoilerIds) ? raw.revealedSpoilerIds : [],
    };
  },

  getUsers(): CommunityUser[] {
    return DEMO_USERS;
  },

  getUserByUsername(username: string): CommunityUser | null {
    return DEMO_USERS.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null;
  },

  getAllReviews(): CommunityReview[] {
    return [...getLocalReviews(), ...DEMO_REVIEWS];
  },

  getReviewsForTitle(
    titleId: number,
    sortBy: ReviewSortOption = 'newest',
    mediaType?: MediaType
  ): CommunityReview[] {
    const interactions = this.getInteractions();
    const filtered = this.getAllReviews().filter(
      (r) => r.titleId === titleId && (!mediaType || r.mediaType === mediaType)
    );

    const likesOf = (r: CommunityReview) =>
      r.baseLikesCount + (interactions.likedReviewIds.includes(r.id) ? 1 : 0);
    const helpfulOf = (r: CommunityReview) =>
      r.baseHelpfulCount + (interactions.helpfulReviewIds.includes(r.id) ? 1 : 0);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === 'highest') return b.rating - a.rating;
      if (sortBy === 'lowest') return a.rating - b.rating;
      if (sortBy === 'most-liked') return likesOf(b) - likesOf(a);
      if (sortBy === 'most-helpful') return helpfulOf(b) - helpfulOf(a);
      return b.createdAt.localeCompare(a.createdAt);
    });
  },

  getLocalUserReviewForTitle(
    titleId: number,
    authorUsername: string,
    mediaType: MediaType = 'movie'
  ): CommunityReview | null {
    return (
      getLocalReviews().find(
        (r) =>
          r.titleId === titleId &&
          r.mediaType === mediaType &&
          r.authorUsername === authorUsername
      ) ?? null
    );
  },

  saveReview(input: {
    id?: string;
    titleId: number;
    mediaType: MediaType;
    titleName: string;
    authorUsername: string;
    authorName: string;
    authorInitials: string;
    rating: number;
    headline: string;
    content: string;
    tags: string[];
    hasSpoiler: boolean;
  }): { review: CommunityReview; error?: string } {
    const existing = getLocalReviews();
    const now = new Date().toISOString();

    if (input.id) {
      const target = existing.find((r) => r.id === input.id);
      if (!target) {
        return {
          review: existing[0],
          error: 'Review could not be found to update.',
        };
      }
      const updated: CommunityReview = {
        ...target,
        rating: input.rating,
        headline: input.headline.trim(),
        content: input.content.trim(),
        tags: input.tags,
        hasSpoiler: input.hasSpoiler,
        updatedAt: now,
      };
      writeSafeStorage(
        KEYS.reviews,
        existing.map((r) => (r.id === input.id ? updated : r))
      );
      notifySync();
      return { review: updated };
    }

    // Prevent duplicate reviews for the same title + mediaType by the same local user
    const duplicate = existing.find(
      (r) =>
        r.titleId === input.titleId &&
        r.mediaType === input.mediaType &&
        r.authorUsername === input.authorUsername
    );
    if (duplicate) {
      return {
        review: duplicate,
        error: 'You have already published a review for this title. Edit your existing review instead.',
      };
    }

    const created: CommunityReview = {
      id: generateStableId('rev'),
      titleId: input.titleId,
      mediaType: input.mediaType,
      titleName: input.titleName,
      authorUsername: input.authorUsername,
      authorName: input.authorName,
      authorInitials: input.authorInitials,
      rating: input.rating,
      headline: input.headline.trim(),
      content: input.content.trim(),
      tags: input.tags,
      hasSpoiler: input.hasSpoiler,
      createdAt: now,
      baseLikesCount: 0,
      baseHelpfulCount: 0,
      isLocalUser: true,
      isDemo: false,
    };

    writeSafeStorage(KEYS.reviews, [created, ...existing]);
    pushLocalActivity({
      type: 'review',
      actorUsername: input.authorUsername,
      actorName: input.authorName,
      actorInitials: input.authorInitials,
      actionText: `reviewed (${input.rating}/10)`,
      targetTitle: input.titleName,
      targetUrl: `/${input.mediaType}/${input.titleId}`,
    });
    notifySync();
    return { review: created };
  },

  deleteReview(reviewId: string): void {
    const next = getLocalReviews().filter((r) => r.id !== reviewId);
    writeSafeStorage(KEYS.reviews, next);
    notifySync();
  },

  toggleReviewLike(reviewId: string, actor?: { username: string; name: string; initials: string; titleName?: string; url?: string }): boolean {
    const state = this.getInteractions();
    const exists = state.likedReviewIds.includes(reviewId);
    const next = exists
      ? state.likedReviewIds.filter((id) => id !== reviewId)
      : [...state.likedReviewIds, reviewId];
    writeSafeStorage(KEYS.interactions, { ...state, likedReviewIds: next });
    if (!exists && actor && actor.titleName && actor.url) {
      pushLocalActivity({
        type: 'like',
        actorUsername: actor.username,
        actorName: actor.name,
        actorInitials: actor.initials,
        actionText: 'liked a review on',
        targetTitle: actor.titleName,
        targetUrl: actor.url,
      });
    }
    notifySync();
    return !exists;
  },

  toggleReviewHelpful(reviewId: string): boolean {
    const state = this.getInteractions();
    const exists = state.helpfulReviewIds.includes(reviewId);
    const next = exists
      ? state.helpfulReviewIds.filter((id) => id !== reviewId)
      : [...state.helpfulReviewIds, reviewId];
    writeSafeStorage(KEYS.interactions, { ...state, helpfulReviewIds: next });
    notifySync();
    return !exists;
  },

  getDiscussions(): Discussion[] {
    return [...getLocalDiscussions(), ...DEMO_DISCUSSIONS];
  },

  /**
   * Reusable configurable ranking formula combining likes, comment count, and recency.
   */
  getTrendingDiscussions(): (Discussion & { commentCount: number; trendScore: number })[] {
    const interactions = this.getInteractions();
    const allComments = this.getAllComments();
    const nowMs = Date.now();

    return this.getDiscussions()
      .map((disc) => {
        const likes =
          disc.baseLikesCount + (interactions.likedDiscussionIds.includes(disc.id) ? 1 : 0);
        const commentCount = allComments.filter((c) => c.discussionId === disc.id).length;
        const ageHours = Math.max(1, (nowMs - new Date(disc.createdAt).getTime()) / 3_600_000);
        const recencyWeight = Math.max(1, 72 / Math.sqrt(ageHours));
        const trendScore = Math.round(likes * 2.5 + commentCount * 4 + recencyWeight * 3);
        return { ...disc, commentCount, trendScore };
      })
      .sort((a, b) => b.trendScore - a.trendScore);
  },

  saveDiscussion(input: {
    id?: string;
    titleId?: number;
    mediaType?: MediaType;
    associatedTitleName?: string;
    category: DiscussionCategory;
    authorUsername: string;
    authorName: string;
    authorInitials: string;
    headline: string;
    content: string;
    tags: string[];
    hasSpoiler: boolean;
  }): Discussion {
    const existing = getLocalDiscussions();
    const now = new Date().toISOString();

    if (input.id) {
      const updatedList = existing.map((d) =>
        d.id === input.id
          ? {
              ...d,
              category: input.category,
              headline: input.headline.trim(),
              content: input.content.trim(),
              tags: input.tags,
              hasSpoiler: input.hasSpoiler,
              associatedTitleName: input.associatedTitleName,
              titleId: input.titleId,
              mediaType: input.mediaType,
              updatedAt: now,
            }
          : d
      );
      writeSafeStorage(KEYS.discussions, updatedList);
      notifySync();
      return updatedList.find((d) => d.id === input.id)!;
    }

    const created: Discussion = {
      id: generateStableId('disc'),
      titleId: input.titleId,
      mediaType: input.mediaType,
      associatedTitleName: input.associatedTitleName,
      category: input.category,
      authorUsername: input.authorUsername,
      authorName: input.authorName,
      authorInitials: input.authorInitials,
      headline: input.headline.trim(),
      content: input.content.trim(),
      tags: input.tags,
      hasSpoiler: input.hasSpoiler,
      createdAt: now,
      baseLikesCount: 0,
      isLocalUser: true,
      isDemo: false,
    };

    writeSafeStorage(KEYS.discussions, [created, ...existing]);
    pushLocalActivity({
      type: 'discussion',
      actorUsername: input.authorUsername,
      actorName: input.authorName,
      actorInitials: input.authorInitials,
      actionText: `started "${input.category}" thread`,
      targetTitle: input.associatedTitleName || input.headline,
      targetUrl: input.titleId && input.mediaType ? `/${input.mediaType}/${input.titleId}` : '/community',
    });
    notifySync();
    return created;
  },

  deleteDiscussion(discussionId: string): void {
    writeSafeStorage(
      KEYS.discussions,
      getLocalDiscussions().filter((d) => d.id !== discussionId)
    );
    writeSafeStorage(
      KEYS.comments,
      getLocalComments().filter((c) => c.discussionId !== discussionId)
    );
    notifySync();
  },

  toggleDiscussionLike(discussionId: string): boolean {
    const state = this.getInteractions();
    const exists = state.likedDiscussionIds.includes(discussionId);
    const next = exists
      ? state.likedDiscussionIds.filter((id) => id !== discussionId)
      : [...state.likedDiscussionIds, discussionId];
    writeSafeStorage(KEYS.interactions, { ...state, likedDiscussionIds: next });
    notifySync();
    return !exists;
  },

  getAllComments(): DiscussionComment[] {
    return [...getLocalComments(), ...DEMO_COMMENTS];
  },

  getCommentsForDiscussion(
    discussionId: string,
    sortBy: 'newest' | 'most-liked' = 'newest'
  ): DiscussionComment[] {
    const interactions = this.getInteractions();
    const likesOf = (c: DiscussionComment) =>
      c.baseLikesCount + (interactions.likedCommentIds.includes(c.id) ? 1 : 0);

    return this.getAllComments()
      .filter((c) => c.discussionId === discussionId)
      .sort((a, b) => {
        if (sortBy === 'most-liked') return likesOf(b) - likesOf(a);
        return b.createdAt.localeCompare(a.createdAt);
      });
  },

  saveComment(input: {
    id?: string;
    discussionId: string;
    parentId: string | null;
    authorUsername: string;
    authorName: string;
    authorInitials: string;
    content: string;
    hasSpoiler: boolean;
  }): DiscussionComment {
    const existing = getLocalComments();
    const now = new Date().toISOString();

    if (input.id) {
      const updated = existing.map((c) =>
        c.id === input.id
          ? { ...c, content: input.content.trim(), hasSpoiler: input.hasSpoiler, updatedAt: now }
          : c
      );
      writeSafeStorage(KEYS.comments, updated);
      notifySync();
      return updated.find((c) => c.id === input.id)!;
    }

    const created: DiscussionComment = {
      id: generateStableId('cmt'),
      discussionId: input.discussionId,
      parentId: input.parentId,
      authorUsername: input.authorUsername,
      authorName: input.authorName,
      authorInitials: input.authorInitials,
      content: input.content.trim(),
      hasSpoiler: input.hasSpoiler,
      createdAt: now,
      baseLikesCount: 0,
      isLocalUser: true,
      isDemo: false,
    };

    writeSafeStorage(KEYS.comments, [created, ...existing]);
    notifySync();
    return created;
  },

  deleteComment(commentId: string): void {
    const existing = getLocalComments();
    // Also remove local replies orphaned by deleted parent
    const toRemove = new Set<string>([commentId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const c of existing) {
        if (c.parentId && toRemove.has(c.parentId) && !toRemove.has(c.id)) {
          toRemove.add(c.id);
          changed = true;
        }
      }
    }
    writeSafeStorage(
      KEYS.comments,
      existing.filter((c) => !toRemove.has(c.id))
    );
    notifySync();
  },

  toggleCommentLike(commentId: string): boolean {
    const state = this.getInteractions();
    const exists = state.likedCommentIds.includes(commentId);
    const next = exists
      ? state.likedCommentIds.filter((id) => id !== commentId)
      : [...state.likedCommentIds, commentId];
    writeSafeStorage(KEYS.interactions, { ...state, likedCommentIds: next });
    notifySync();
    return !exists;
  },

  revealSpoiler(itemId: string): void {
    const state = this.getInteractions();
    if (state.revealedSpoilerIds.includes(itemId)) return;
    writeSafeStorage(KEYS.interactions, {
      ...state,
      revealedSpoilerIds: [...state.revealedSpoilerIds, itemId],
    });
    notifySync();
  },

  hideSpoiler(itemId: string): void {
    const state = this.getInteractions();
    writeSafeStorage(KEYS.interactions, {
      ...state,
      revealedSpoilerIds: state.revealedSpoilerIds.filter((id) => id !== itemId),
    });
    notifySync();
  },

  getActivityFeed(): CommunityActivityItem[] {
    return [...getLocalActivities(), ...DEMO_ACTIVITIES].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  },

  recordLibraryActivity(entry: Omit<CommunityActivityItem, 'id' | 'createdAt' | 'isLocalUser'>): void {
    pushLocalActivity(entry);
    notifySync();
  },

  getCommunityRatingStats(
    titleId: number,
    userRating: number | null,
    mediaType: MediaType = 'movie'
  ): CommunityRatingStats {
    const compositeKey = toTitleKey(titleId, mediaType);
    const sample = DEMO_RATING_DISTRIBUTIONS[compositeKey];
    const counts = sample ? [...sample] : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    // Add local reviews' ratings strictly matching both TMDB ID and mediaType
    const localTitleReviews = getLocalReviews().filter(
      (r) => r.titleId === titleId && r.mediaType === mediaType
    );
    for (const r of localTitleReviews) {
      const idx = Math.min(9, Math.max(0, Math.round(r.rating) - 1));
      counts[idx] += 1;
    }

    // Add user's star rating if not already counted via a local review
    if (userRating !== null && localTitleReviews.length === 0) {
      const idx = Math.min(9, Math.max(0, Math.round(userRating) - 1));
      counts[idx] += 1;
    }

    const totalRatings = counts.reduce((sum, c) => sum + c, 0);
    const weightedSum = counts.reduce((sum, c, idx) => sum + c * (idx + 1), 0);
    const averageRating = totalRatings > 0 ? Number((weightedSum / totalRatings).toFixed(1)) : 0;

    return {
      averageRating,
      totalRatings,
      distribution: counts.map((count, idx) => ({ score: idx + 1, count })),
      userRating,
      includesDemoSample: Boolean(sample),
    };
  },

  resetLocalCommunityData(): void {
    removeSafeStorage(KEYS.reviews);
    removeSafeStorage(KEYS.discussions);
    removeSafeStorage(KEYS.comments);
    removeSafeStorage(KEYS.interactions);
    removeSafeStorage(KEYS.activity);
    notifySync();
  },
};
