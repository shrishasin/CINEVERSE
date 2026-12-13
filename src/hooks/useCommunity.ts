import { useCallback, useEffect, useState } from 'react';
import { communityService } from '@/services/communityService';
import { MediaType } from '@/types/cineverse';
import {
  CommunityActivityItem,
  CommunityInteractionState,
  CommunityRatingStats,
  CommunityReview,
  Discussion,
  DiscussionComment,
  ReviewSortOption,
} from '@/types/community';

export function useCommunitySync(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const handler = () => setTick((t) => t + 1);
    window.addEventListener(communityService.syncEventName, handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(communityService.syncEventName, handler);
      window.removeEventListener('storage', handler);
    };
  }, []);
  return tick;
}

export function useReviews(
  titleId: number,
  sortBy: ReviewSortOption = 'newest',
  mediaType: MediaType = 'movie'
) {
  const tick = useCommunitySync();
  const [reviews, setReviews] = useState<CommunityReview[]>(() =>
    communityService.getReviewsForTitle(titleId, sortBy, mediaType)
  );
  const [interactions, setInteractions] = useState<CommunityInteractionState>(() =>
    communityService.getInteractions()
  );

  useEffect(() => {
    setReviews(communityService.getReviewsForTitle(titleId, sortBy, mediaType));
    setInteractions(communityService.getInteractions());
  }, [titleId, sortBy, mediaType, tick]);

  return { reviews, interactions };
}

export function useDiscussions() {
  const tick = useCommunitySync();
  const [discussions, setDiscussions] = useState<
    (Discussion & { commentCount: number; trendScore: number })[]
  >(() => communityService.getTrendingDiscussions());
  const [interactions, setInteractions] = useState<CommunityInteractionState>(() =>
    communityService.getInteractions()
  );

  useEffect(() => {
    setDiscussions(communityService.getTrendingDiscussions());
    setInteractions(communityService.getInteractions());
  }, [tick]);

  const getComments = useCallback(
    (discussionId: string, sortBy: 'newest' | 'most-liked' = 'newest'): DiscussionComment[] => {
      void tick;
      return communityService.getCommentsForDiscussion(discussionId, sortBy);
    },
    [tick]
  );

  return { discussions, interactions, getComments };
}

export function useCommunityInteractions() {
  const tick = useCommunitySync();
  const [activityFeed, setActivityFeed] = useState<CommunityActivityItem[]>(() =>
    communityService.getActivityFeed()
  );
  const [allReviews, setAllReviews] = useState<CommunityReview[]>(() =>
    communityService.getAllReviews()
  );

  useEffect(() => {
    setActivityFeed(communityService.getActivityFeed());
    setAllReviews(communityService.getAllReviews());
  }, [tick]);

  return {
    activityFeed,
    allReviews,
    users: communityService.getUsers(),
  };
}

export function useCommunityRatingStats(
  titleId: number,
  userRating: number | null,
  mediaType: MediaType = 'movie'
): CommunityRatingStats {
  const tick = useCommunitySync();
  const [stats, setStats] = useState<CommunityRatingStats>(() =>
    communityService.getCommunityRatingStats(titleId, userRating, mediaType)
  );

  useEffect(() => {
    setStats(communityService.getCommunityRatingStats(titleId, userRating, mediaType));
  }, [titleId, userRating, mediaType, tick]);

  return stats;
}
