import { MediaType } from './cineverse';

export type DiscussionCategory =
  | 'General Discussion'
  | 'Theories and Predictions'
  | 'Ending Explained'
  | 'Characters and Casting'
  | 'Recommendations'
  | 'News and Announcements';

export type ReviewSortOption =
  | 'newest'
  | 'oldest'
  | 'highest'
  | 'lowest'
  | 'most-liked'
  | 'most-helpful';

export interface CommunityUser {
  username: string;
  displayName: string;
  avatarInitials: string;
  avatarColor: string;
  bio: string;
  favoriteGenres: string[];
  joinedAt: string;
  isDemo: boolean;
  favouriteTitleRefs: { id: number; mediaType: MediaType; title: string }[];
}

export interface CommunityReview {
  id: string;
  titleId: number;
  mediaType: MediaType;
  titleName: string;
  authorUsername: string;
  authorName: string;
  authorInitials: string;
  rating: number; // 1 - 10
  headline: string;
  content: string;
  tags: string[];
  hasSpoiler: boolean;
  createdAt: string;
  updatedAt?: string;
  baseLikesCount: number;
  baseHelpfulCount: number;
  isLocalUser: boolean;
  isDemo: boolean;
}

export interface DiscussionComment {
  id: string;
  discussionId: string;
  parentId: string | null;
  authorUsername: string;
  authorName: string;
  authorInitials: string;
  content: string;
  hasSpoiler: boolean;
  createdAt: string;
  updatedAt?: string;
  baseLikesCount: number;
  isLocalUser: boolean;
  isDemo: boolean;
}

export interface Discussion {
  id: string;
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
  createdAt: string;
  updatedAt?: string;
  baseLikesCount: number;
  isLocalUser: boolean;
  isDemo: boolean;
}

export interface CommunityActivityItem {
  id: string;
  type: 'review' | 'discussion' | 'rating' | 'watchlist' | 'favourite' | 'like';
  actorUsername: string;
  actorName: string;
  actorInitials: string;
  actionText: string;
  targetTitle: string;
  targetUrl: string;
  createdAt: string;
  isLocalUser: boolean;
}

export interface CommunityRatingDistribution {
  score: number; // 1..10
  count: number;
}

export interface CommunityRatingStats {
  averageRating: number;
  totalRatings: number;
  distribution: CommunityRatingDistribution[];
  userRating: number | null;
  includesDemoSample: boolean;
}

export interface CommunityInteractionState {
  likedReviewIds: string[];
  helpfulReviewIds: string[];
  likedDiscussionIds: string[];
  likedCommentIds: string[];
  revealedSpoilerIds: string[];
}
