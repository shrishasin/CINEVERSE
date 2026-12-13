export interface TmdbPaginated<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbMovieItem {
  id: number;
  title?: string;
  original_title?: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  genre_ids?: number[];
  original_language?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  adult?: boolean;
}

export interface TmdbTvItem {
  id: number;
  name?: string;
  original_name?: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date?: string;
  genre_ids?: number[];
  original_language?: string;
  origin_country?: string[];
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
}

export interface TmdbVideoItem {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official: boolean;
  published_at?: string;
}

export interface TmdbCastItem {
  id: number;
  name: string;
  character?: string;
  profile_path: string | null;
  order?: number;
}

export interface TmdbCrewItem {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path: string | null;
}

export interface TmdbCreditsResponse {
  id: number;
  cast: TmdbCastItem[];
  crew: TmdbCrewItem[];
}

export interface TmdbReviewItem {
  id: string;
  author: string;
  author_details?: {
    name?: string;
    username?: string;
    rating?: number | null;
  };
  content: string;
  created_at: string;
  updated_at?: string;
}

export interface TmdbWatchProviderEntry {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
}

export interface TmdbWatchProvidersCountry {
  link?: string;
  flatrate?: TmdbWatchProviderEntry[];
  rent?: TmdbWatchProviderEntry[];
  buy?: TmdbWatchProviderEntry[];
}

export interface TmdbWatchProvidersResponse {
  id: number;
  results: Record<string, TmdbWatchProvidersCountry>;
}

export interface TmdbReleaseDatesResponse {
  id: number;
  results: {
    iso_3166_1: string;
    release_dates: {
      certification: string;
      type: number;
      release_date: string;
    }[];
  }[];
}

export interface TmdbContentRatingsResponse {
  id: number;
  results: {
    iso_3166_1: string;
    rating: string;
  }[];
}

export interface TmdbMovieDetailResponse extends TmdbMovieItem {
  tagline?: string;
  runtime?: number | null;
  status?: string;
  genres: TmdbGenre[];
  spoken_languages?: { iso_639_1: string; english_name: string; name: string }[];
  production_companies?: { id: number; name: string; origin_country: string; logo_path: string | null }[];
  production_countries?: { iso_3166_1: string; name: string }[];
  credits?: TmdbCreditsResponse;
  videos?: { results: TmdbVideoItem[] };
  similar?: TmdbPaginated<TmdbMovieItem>;
  recommendations?: TmdbPaginated<TmdbMovieItem>;
  reviews?: TmdbPaginated<TmdbReviewItem>;
  release_dates?: TmdbReleaseDatesResponse;
  'watch/providers'?: TmdbWatchProvidersResponse;
}

export interface TmdbTvSeasonItem {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  episode_count: number;
  air_date: string | null;
}

export interface TmdbEpisodeItem {
  id: number;
  name: string;
  overview: string;
  air_date: string | null;
  episode_number: number;
  season_number: number;
  still_path: string | null;
  runtime: number | null;
  vote_average: number;
  vote_count: number;
}

export interface TmdbSeasonDetailResponse {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  air_date: string | null;
  episodes: TmdbEpisodeItem[];
}

export type TmdbMultiSearchItem =
  | (TmdbMovieItem & { media_type: 'movie' })
  | (TmdbTvItem & { media_type: 'tv' })
  | (TmdbPersonItem & { media_type: 'person' });

export interface TmdbTvDetailResponse extends TmdbTvItem {
  tagline?: string;
  episode_run_time?: number[];
  number_of_episodes?: number;
  number_of_seasons?: number;
  seasons?: TmdbTvSeasonItem[];
  status?: string;
  genres: TmdbGenre[];
  spoken_languages?: { iso_639_1: string; english_name: string; name: string }[];
  production_companies?: { id: number; name: string; origin_country: string; logo_path: string | null }[];
  production_countries?: { iso_3166_1: string; name: string }[];
  credits?: TmdbCreditsResponse;
  aggregate_credits?: TmdbCreditsResponse;
  videos?: { results: TmdbVideoItem[] };
  similar?: TmdbPaginated<TmdbTvItem>;
  recommendations?: TmdbPaginated<TmdbTvItem>;
  reviews?: TmdbPaginated<TmdbReviewItem>;
  content_ratings?: TmdbContentRatingsResponse;
  'watch/providers'?: TmdbWatchProvidersResponse;
}

export interface TmdbPersonItem {
  id: number;
  name: string;
  known_for_department?: string;
  profile_path: string | null;
  popularity?: number;
  known_for?: (TmdbMovieItem & TmdbTvItem & { media_type?: 'movie' | 'tv' })[];
}

export interface TmdbPersonDetailResponse {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  known_for_department: string;
  profile_path: string | null;
  popularity: number;
  also_known_as: string[];
  combined_credits?: {
    cast: {
      id: number;
      media_type: 'movie' | 'tv';
      title?: string;
      name?: string;
      poster_path: string | null;
      release_date?: string;
      first_air_date?: string;
      character?: string;
      vote_average?: number;
      popularity?: number;
    }[];
    crew: {
      id: number;
      media_type: 'movie' | 'tv';
      title?: string;
      name?: string;
      poster_path: string | null;
      release_date?: string;
      first_air_date?: string;
      job?: string;
      department?: string;
      vote_average?: number;
      popularity?: number;
    }[];
  };
  images?: {
    profiles: {
      file_path: string;
      width: number;
      height: number;
      vote_average: number;
    }[];
  };
}
