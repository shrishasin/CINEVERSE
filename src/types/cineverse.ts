export type MediaType = 'movie' | 'tv';

export type TitleCompositeKey = `${MediaType}-${number}`;

export type ReleaseStatus = 'Released' | 'Upcoming' | 'In Production' | 'Returning Series' | 'Ended' | string;

export type CinemaRegionCategory =
  | 'hollywood'
  | 'indian'
  | 'south-indian'
  | 'anime'
  | 'international'
  | 'series';

export interface GenreItem {
  id: number;
  name: string;
}

export interface NormalizedGenreItem extends GenreItem {
  mediaType: MediaType;
}

export interface VideoAsset {
  id: string;
  key: string; // YouTube video ID
  name: string;
  type: 'Trailer' | 'Teaser' | 'Clip' | 'Featurette';
  official: boolean;
}

export interface CastCredit {
  celebrityId: number; // TMDB Person ID
  name: string;
  character: string;
  profilePath: string | null;
  order: number;
}

export interface CrewCredit {
  celebrityId: number;
  name: string;
  job: string;
  department: 'Directing' | 'Writing' | 'Production' | 'Sound' | 'Camera';
  profilePath: string | null;
}

export interface StreamingProvider {
  providerId: number;
  name: string;
  type: 'Stream' | 'Rent' | 'Buy';
  region: string;
  logoPath: string | null;
  brandColor?: string;
}

export interface ReviewItem {
  id: string;
  author: string;
  authorHandle: string;
  rating: number | null; // out of 10
  headline: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  isUserReview?: boolean;
  helpfulCount: number;
}

export interface TitleSummary {
  id: number; // TMDB ID
  mediaType: MediaType;
  title: string;
  originalTitle: string;
  tagline?: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string; // YYYY-MM-DD
  year: number;
  runtime: number; // minutes (or avg episode runtime for TV)
  episodeCount?: number;
  seasonCount?: number;
  genres: string[];
  genreIds?: number[];
  originalLanguage: string; // ISO 639-1
  spokenLanguages: string[];
  originCountry: string[];
  tmdbRating: number; // 0 - 10
  voteCount: number;
  popularityScore: number;
  status: ReleaseStatus;
  regionCategory: CinemaRegionCategory;
  certification?: string;
}

export interface TvSeasonSummary {
  id: number;
  name: string;
  overview: string;
  posterPath: string | null;
  seasonNumber: number;
  episodeCount: number;
  airDate: string | null;
}

export interface TvEpisode {
  id: number;
  episodeNumber: number;
  seasonNumber: number;
  name: string;
  overview: string;
  airDate: string | null;
  runtime: number | null;
  stillPath: string | null;
  voteAverage: number;
  voteCount: number;
}

export interface TvSeasonDetail {
  id: number;
  name: string;
  overview: string;
  posterPath: string | null;
  seasonNumber: number;
  airDate: string | null;
  episodes: TvEpisode[];
}

export interface WatchProvidersResult {
  providers: StreamingProvider[];
  link?: string;
  regionUsed: string;
  availableRegions: string[];
}

export interface TitleDetail extends TitleSummary {
  productionCompanies: {
    id: number;
    name: string;
    originCountry: string;
    logoPath?: string | null;
  }[];
  seasons?: TvSeasonSummary[];
  videos: VideoAsset[];
  cast: CastCredit[];
  crew: CrewCredit[];
  streamingProviders?: StreamingProvider[];
  watchProvidersLink?: string;
  watchRegion?: string;
  availableProviderRegions?: string[];
  streamingNote?: string;
  similar: TitleSummary[];
  recommendations: TitleSummary[];
  reviews: ReviewItem[];
}

export type MultiSearchResultItem =
  | { resultType: 'movie' | 'tv'; title: TitleSummary }
  | { resultType: 'person'; person: CelebrityProfile };

export interface CelebrityCredit {
  titleId: number;
  mediaType: MediaType;
  title: string;
  year: number;
  posterPath: string | null;
  roleOrJob: string;
  department: 'Acting' | 'Directing' | 'Writing' | 'Production';
  rating: number;
}

export interface AwardEntry {
  event: string;
  year: number;
  category: string;
  work: string;
  outcome: 'Winner' | 'Nominee';
}

export interface CelebrityProfile {
  id: number; // TMDB Person ID
  name: string;
  knownForDepartment: string;
  biography: string;
  birthday: string | null;
  placeOfBirth: string | null;
  profilePath: string | null;
  popularity: number;
  alsoKnownAs: string[];
  credits: CelebrityCredit[];
  profileImages?: string[];
  awards: AwardEntry[];
}

export interface DiscoverFilters {
  query?: string;
  mediaType?: MediaType;
  genre?: string; // TMDB genre ID or 'all'
  year?: string;
  language?: string;
  minRating?: number;
  status?: 'all' | 'Released' | 'Upcoming';
  region?: 'all' | CinemaRegionCategory;
  sortBy?: 'popularity' | 'rating' | 'releaseDate';
  page?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface LibraryTitleRef {
  id: number;
  mediaType: MediaType;
  addedAt?: string;
}

export type MoodId =
  | 'feel-good'
  | 'mind-blowing'
  | 'emotional'
  | 'romantic'
  | 'suspenseful'
  | 'terrifying'
  | 'adventure'
  | 'relaxing'
  | 'inspirational'
  | 'funny'
  | 'dark-gritty'
  | 'nostalgic';

export interface MoodDefinition {
  id: MoodId;
  label: string;
  tagline: string;
  description: string;
  genreIds: number[];
  minRating: number;
  sortBy: 'popularity' | 'rating' | 'releaseDate';
  yearHint?: string;
  gradient: string;
  accentColor: string;
}

export interface DiscoveryPreferences {
  favoriteGenreIds: number[];
  preferredLanguages: string[];
  favoriteDecades: string[];
  minRating: number;
  mediaPreference: 'all' | MediaType;
}

export interface VisitedTitleInteraction {
  id: number;
  mediaType: MediaType;
  title: string;
  genreIds: number[];
  originalLanguage: string;
  year: number;
  visitedAt: string;
}

export interface QuizAnswers {
  mood: MoodId | null;
  genreIds: number[];
  mediaType: MediaType;
  language: string;
  runtimeRange: 'any' | 'short' | 'medium' | 'epic';
  discoveryStyle: 'popular' | 'hidden-gem';
}

export interface InteractionLog {
  visitedTitles: VisitedTitleInteraction[];
  selectedMoods: { mood: MoodId; at: string }[];
  lastQuizAnswers: QuizAnswers | null;
}

export interface ScoredTitle extends TitleSummary {
  matchScore: number;
  matchReasons: string[];
}

export interface UserBackendPreferences {
  preferredGenres: number[];
  preferredLanguages: string[];
  preferredDecades: string[];
  preferredMediaType: 'all' | 'movie' | 'tv';
  preferredRegion: string;
  minimumRating: number;
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar?: string | null;
  avatarInitials: string;
  bio: string;
  role?: 'USER' | 'ADMIN';
  joinedAt: string;
  favoriteGenres: string[];
  preferences?: UserBackendPreferences;
}

export interface UserRatingEntry {
  titleId: number;
  mediaType: MediaType;
  rating: number;
  updatedAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}
