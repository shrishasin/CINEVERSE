import {
  CelebrityProfile,
  DiscoverFilters,
  GenreItem,
  LibraryTitleRef,
  MediaType,
  MultiSearchResultItem,
  PaginatedResponse,
  ScoredTitle,
  TitleDetail,
  TitleSummary,
  TvSeasonDetail,
  UserProfile,
  VideoAsset,
  WatchProvidersResult,
} from '@/types/cineverse';
import {
  CommunityActivityItem,
  CommunityRatingStats,
  CommunityReview,
  CommunityUser,
  Discussion,
  DiscussionCategory,
  DiscussionComment,
  ReviewSortOption,
} from '@/types/community';
import {
  AwardCeremony,
  BoxOfficeEntry,
  BoxOfficeScope,
  DataSourceType,
  EntertainmentNewsItem,
  ReleaseCalendarItem,
} from '@/types/entertainment';
import type { ScoringContext } from '@/utils/recommendationScoring';

export interface HomeCatalogData {
  featuredHero: TitleDetail[];
  trendingNow: TitleSummary[];
  trendingTvShows: TitleSummary[];
  popularMovies: TitleSummary[];
  popularTvShows: TitleSummary[];
  topRatedMovies: TitleSummary[];
  topRatedTvShows: TitleSummary[];
  upcomingReleases: TitleSummary[];
  nowPlaying: TitleSummary[];
  popularIndianCinema: TitleSummary[];
  southIndianCinema: TitleSummary[];
  animeCollection: TitleSummary[];
  recommendedForYou: TitleSummary[];
}

export interface SearchSuggestionsData {
  titles: TitleSummary[];
  celebrities: CelebrityProfile[];
}

export interface ChartsCatalogData {
  topMovies: TitleSummary[];
  topTvShows: TitleSummary[];
  trending: TitleSummary[];
  popularCelebrities: CelebrityProfile[];
  upcoming: TitleSummary[];
}

export interface MovieProvider {
  getGenres(signal?: AbortSignal): Promise<GenreItem[]>;
  discover(filters: DiscoverFilters, signal?: AbortSignal): Promise<PaginatedResponse<TitleSummary>>;
  getDetail(id: number, signal?: AbortSignal, region?: string): Promise<TitleDetail>;
  getWatchProviders(
    id: number,
    region?: string,
    signal?: AbortSignal
  ): Promise<WatchProvidersResult>;
}

export interface TVProvider {
  getGenres(signal?: AbortSignal): Promise<GenreItem[]>;
  discover(filters: DiscoverFilters, signal?: AbortSignal): Promise<PaginatedResponse<TitleSummary>>;
  getDetail(id: number, signal?: AbortSignal, region?: string): Promise<TitleDetail>;
  getWatchProviders(
    id: number,
    region?: string,
    signal?: AbortSignal
  ): Promise<WatchProvidersResult>;
  getOnTheAir(page?: number, signal?: AbortSignal): Promise<PaginatedResponse<TitleSummary>>;
  getAiringToday(page?: number, signal?: AbortSignal): Promise<PaginatedResponse<TitleSummary>>;
  getSeasonDetail(
    tvId: number,
    seasonNumber: number,
    signal?: AbortSignal
  ): Promise<TvSeasonDetail>;
}

export interface CelebrityProvider {
  getPopular(page?: number, signal?: AbortSignal): Promise<PaginatedResponse<CelebrityProfile>>;
  search(
    query: string,
    page?: number,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<CelebrityProfile>>;
  getById(id: number, signal?: AbortSignal): Promise<CelebrityProfile>;
}

export interface DiscoveryProvider {
  getHomeSections(favoriteGenres?: string[], signal?: AbortSignal): Promise<HomeCatalogData>;
  getGenres(mediaType: MediaType, signal?: AbortSignal): Promise<GenreItem[]>;
  discoverTitles(
    filters: DiscoverFilters,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<TitleSummary>>;
  getTitleById(
    id: number,
    mediaType?: MediaType,
    signal?: AbortSignal,
    region?: string
  ): Promise<TitleDetail>;
  getTitleVideos(id: number, mediaType?: MediaType, signal?: AbortSignal): Promise<VideoAsset[]>;
  getTitlesByRefs(refs: LibraryTitleRef[], signal?: AbortSignal): Promise<TitleSummary[]>;
  searchSuggestions(query: string, signal?: AbortSignal): Promise<SearchSuggestionsData>;
  multiSearch(
    query: string,
    page?: number,
    signal?: AbortSignal
  ): Promise<PaginatedResponse<MultiSearchResultItem>>;
  getCharts(signal?: AbortSignal): Promise<ChartsCatalogData>;
}

export interface RecommendationProvider {
  scoreCandidates(
    candidates: TitleSummary[],
    context: ScoringContext,
    options?: { excludeWatched?: boolean; limit?: number }
  ): ScoredTitle[];
}

export interface LibraryProvider {
  isInWatchlist(titleId: number, mediaType?: MediaType): boolean;
  addToWatchlist(titleId: number, mediaType?: MediaType): boolean;
  removeFromWatchlist(titleId: number, mediaType?: MediaType): void;
  toggleWatchlist(titleId: number, mediaType?: MediaType): boolean;
  isWatched(titleId: number, mediaType?: MediaType): boolean;
  toggleWatched(titleId: number, mediaType?: MediaType): boolean;
  isFavourite(titleId: number, mediaType?: MediaType): boolean;
  toggleFavourite(titleId: number, mediaType?: MediaType): boolean;
  getUserRating(titleId: number, mediaType?: MediaType): number | null;
  setUserRating(titleId: number, mediaType: MediaType, rating: number): void;
  recordVisit(titleId: number, mediaType?: MediaType): void;
  removeRecentlyVisited(titleId: number, mediaType?: MediaType): void;
  clearRecentlyVisited(): void;
}

export interface UserProfileProvider {
  getCurrentUser(): UserProfile | null;
  updateFavoriteGenres(genres: string[]): Promise<void>;
  updateProfile(
    updates: Partial<Pick<UserProfile, 'name' | 'username' | 'avatar' | 'bio'>>
  ): Promise<{ ok: boolean; error?: string }>;
}

export interface AuthProviderService extends UserProfileProvider {
  isAuthenticated: boolean;
  authLoading: boolean;
  login(email: string, password: string): Promise<{ ok: boolean; error?: string }>;
  register(payload: {
    name: string;
    username: string;
    email: string;
    password: string;
  }): Promise<{ ok: boolean; error?: string }>;
  updatePreferences(updates: {
    preferredGenres?: number[];
    preferredLanguages?: string[];
    preferredDecades?: string[];
    preferredMediaType?: 'all' | 'movie' | 'tv';
    preferredRegion?: string;
    minimumRating?: number;
  }): Promise<{ ok: boolean; error?: string }>;
  logout(): Promise<void>;
}

export interface CommunityProvider {
  getReviewsForTitle(
    titleId: number,
    sortBy?: ReviewSortOption,
    mediaType?: MediaType
  ): CommunityReview[];
  getAllReviews(): CommunityReview[];
  getLocalUserReviewForTitle(
    titleId: number,
    authorUsername: string,
    mediaType?: MediaType
  ): CommunityReview | null;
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
  }): { review: CommunityReview; error?: string };
  deleteReview(reviewId: string): void;
  getDiscussions(): Discussion[];
  getTrendingDiscussions(): (Discussion & { commentCount: number; trendScore: number })[];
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
  }): Discussion;
  deleteDiscussion(discussionId: string): void;
  getCommentsForDiscussion(
    discussionId: string,
    sortBy?: 'newest' | 'most-liked'
  ): DiscussionComment[];
  getActivityFeed(): CommunityActivityItem[];
  getCommunityRatingStats(
    titleId: number,
    userRating: number | null,
    mediaType?: MediaType
  ): CommunityRatingStats;
  getUsers(): CommunityUser[];
}

export interface NewsProvider {
  getNews(
    category?: string
  ): Promise<{ items: EntertainmentNewsItem[]; source: DataSourceType }>;
}

export interface BoxOfficeProvider {
  getBoxOffice(
    scope?: BoxOfficeScope | 'All',
    year?: string
  ): Promise<{ items: BoxOfficeEntry[]; source: DataSourceType }>;
}

export interface AwardsProvider {
  getAwards(
    region?: string
  ): Promise<{ items: AwardCeremony[]; source: DataSourceType }>;
}

export interface ReleaseProvider {
  getUpcomingReleases(
    mediaType?: MediaType | 'all',
    signal?: AbortSignal
  ): Promise<{
    items: ReleaseCalendarItem[];
    source: Extract<DataSourceType, 'live' | 'demo' | 'unavailable'>;
  }>;
}
